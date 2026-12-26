// 立个 flag：开局前自愿挑一个目标，做到了结算时多拿压岁钱，没做到不扣。每日一局和练功房不适用。
// 数值和文案都在这里。不用任何随机数。
import { P, M, T, OB } from './state';
import { BOSS_AT } from './util';

export type FlagDef = {
  n: string; // 目标
  lv: number; // 0 好办，1 有点难，2 硬气
  win?: boolean; // 要通关才算
  prog?: () => string; // 进行中的进度
  ok: () => boolean; // 条件（要通关的，通关时才看）
  bad?: () => string; // 已经做不到了就说为什么
  down: string; // 没做到时的俏皮话
};

export const FLAG = {
  money: [40, 80, 150], // 按目标难度给的压岁钱，再乘游戏难度的压岁钱倍率
  rolls: 60,
  eat: 12,
  cai: 3,
  hp: 0.8,
};
export const FLAG_LV = ['好办', '有点难', '硬气'];
const FLAG_CAI_LAST = 9; // 十分钟里一共来 9 次奇遇（见 data-world.ts 的 FORT）

// 这一局还最多能采几次青
function flagCaiLeft() {
  let n = OB.filter(o => o.k === 'cai' && !o.done).length;
  for (let i = P.fo; i < FLAG_CAI_LAST; i++) if (P.bag[i % P.bag.length] === 'cai') n++;
  return n;
}
// 请过的神明里不算拜年帖送的那位
const flagGods = () => (P.gods?.length || 0) as number;

export const FLAGS: Record<string, FlagDef> = {
  reach: {
    n: '撑到年兽现身',
    lv: 0,
    ok: () => T >= BOSS_AT,
    down: '年兽还在路上，flag 先倒了。',
  },
  rolls: {
    n: `一局翻 ${FLAG.rolls} 个跟头`,
    lv: 0,
    prog: () => `跟头 ${Math.min(P.rolls, FLAG.rolls)} / ${FLAG.rolls}`,
    ok: () => P.rolls >= FLAG.rolls,
    down: '跟头没翻够，flag 自己打了个滚。',
  },
  eat: {
    n: `一局吃 ${FLAG.eat} 份好吃的`,
    lv: 0,
    prog: () => `吃了 ${Math.min(P.eat || 0, FLAG.eat)} / ${FLAG.eat}`,
    ok: () => (P.eat || 0) >= FLAG.eat,
    down: '没吃够，flag 饿倒了。',
  },
  cai: {
    n: `一局采青 ${FLAG.cai} 次`,
    lv: 1,
    prog: () => `采青 ${Math.min(P.cai, FLAG.cai)} / ${FLAG.cai}`,
    ok: () => P.cai >= FLAG.cai,
    bad: () => (!P.won && P.cai + flagCaiLeft() < FLAG.cai ? '剩下的青不够采了' : ''),
    down: '青菜还挂在那儿，flag 先蔫了。',
  },
  healthy: {
    n: `通关时血量还有 ${Math.round(FLAG.hp * 100)}% 以上`,
    lv: 1,
    win: true,
    prog: () => `现在血量 ${Math.max(0, Math.floor((P.hp / P.mhp) * 100))}%`,
    ok: () => P.hp >= P.mhp * FLAG.hp,
    down: '说好的满面红光，flag 脸都白了。',
  },
  nogod: {
    n: '一位神明都不请，通关',
    lv: 1,
    win: true,
    ok: () => !flagGods(),
    bad: () => (flagGods() ? '已经请过神明了' : ''),
    down: '说好靠自己的，flag 上香去了。',
  },
  one: {
    n: '只带一件武器通关',
    lv: 2,
    win: true,
    ok: () => P.maxW <= 1,
    bad: () => (P.maxW > 1 ? '手上已经不止一件武器了' : ''),
    down: '说好一招鲜的，flag 挑花了眼。',
  },
  noroll: {
    n: '全程不翻滚，通关',
    lv: 2,
    win: true,
    ok: () => !P.rolls,
    bad: () => (P.rolls ? '已经翻过跟头了' : ''),
    down: '脚比嘴快，flag 跟着翻过去了。',
  },
};

export const flagValid = k => Object.hasOwn(FLAGS, k || '');
export const flagBonus = (k: string, coin: number) => Math.round(FLAG.money[FLAGS[k].lv] * coin);
// 打完过一局的人才看得到
export const flagUnlocked = () => !!(Object.keys(M.best || {}).length || M.day?.d);
export const flagChosen = () => (flagUnlocked() && flagValid(M.flag) ? M.flag : '');

// 开局时记下这一局的 flag。采青的目标要保证十分钟里真的挂得出这么多次青
export function flagBegin(daily: boolean) {
  P.flag = daily ? '' : flagChosen();
  if (P.flag !== 'cai') return;
  // 年货摊的位置不能动，采青只补在其余时间点
  const at = [7, 4, 1, 6, 3, 0];
  let n = P.bag.slice(0, FLAG_CAI_LAST).filter(k => k === 'cai').length;
  for (const i of at) if (n < FLAG.cai && P.bag[i] !== 'market' && P.bag[i] !== 'cai') ((P.bag[i] = 'cai'), n++);
}

// 结算时调用（通关、倒下、中途结算都会走到）。压岁钱每局只给一次
export function flagSettle(win: boolean) {
  const k = P.flag;
  if (!k || P.flagRes === 'ok') return;
  const f = FLAGS[k];
  // 要通关的目标：打赢那一刻定下来，之后接着守岁不再改
  if (f.win) {
    if (P.flagRes) return;
    if (win) P.flagRes = f.ok() ? 'ok' : 'no';
    else if (!P.won) P.flagRes = 'no';
  } else if (f.ok()) P.flagRes = 'ok';
  if (P.flagRes === 'ok') {
    P.flagGot = flagBonus(k, P.df.coin);
    M.money += P.flagGot;
  }
}

// 现在的状态：ok 做到了，no 倒了，open 还在做
export function flagState(): { s: 'ok' | 'no' | 'open'; why: string } {
  const f = FLAGS[P.flag];
  if (P.flagRes === 'ok') return { s: 'ok', why: '做到了' };
  if (P.flagRes === 'no') return { s: 'no', why: '已经倒了' };
  const bad = f.bad?.();
  if (bad) return { s: 'no', why: bad };
  if (!f.win && f.ok()) return { s: 'ok', why: '做到了' };
  return { s: 'open', why: [f.prog?.(), f.win ? '通关时见分晓' : ''].filter(Boolean).join('，') || '还在路上' };
}

// 暂停面板里的一节
export function flagBoard() {
  if (!P.flag) return '';
  const st = flagState(),
    money = flagBonus(P.flag, P.df.coin),
    tail = st.s === 'ok' ? `结算时多拿 ${money} 压岁钱` : st.s === 'no' ? '倒了也不扣钱' : `做到了多拿 ${money} 压岁钱`;
  return `<section class="flag-pz ${st.s}"><h2>立的 flag</h2><p><b>${FLAGS[P.flag].n}</b></p><p>${st.why}。${tail}</p></section>`;
}
// 结算里的一行
// more：这一局还能接着玩
export function flagRow(more = false): [string, string][] {
  if (!P.flag) return [];
  const f = FLAGS[P.flag];
  if (P.flagRes === 'ok') return [['目标', `${f.n}：做到了，多拿 ${P.flagGot} 压岁钱`]];
  // 通关结算时还能接着守岁补上的
  if (more && !P.flagRes && P.won && !f.win) return [['目标', `${f.n}：还差一点，接着守岁还能补上`]];
  return [['目标', `flag 倒了：${f.down}`]];
}

// 主菜单上的入口按钮（放在其他按钮后面，不把“开始守岁”往下挤）
export const flagEntry = (open: () => void): [string, () => void, number][] =>
  flagUnlocked() ? [[flagChosen() ? 'flag 已立' : '立个 flag', open, 1]] : [];
// 选起手武器时提醒一句
export const flagLead = () => (P.flag ? `立了 flag：${FLAGS[P.flag].n}` : '');
export const flagPage = (coin: number) => {
  const item = (k: string, name: string, sub: string, pay: string) =>
    `<button type="button" data-flag="${k}" class="${flagChosen() === k ? 'on' : ''}"><b>${name}</b><span>${sub}</span><em>${pay}</em></button>`;
  return `<div class="lst flag-lst">${item('', '这局不立', '轻轻松松守个岁', '')}${Object.entries(FLAGS)
    .map(([k, f]) => item(k, f.n, FLAG_LV[f.lv], `+${flagBonus(k, coin)}`))
    .join('')}</div>`;
};
