// 无尽模式：10 分钟通关后继续守岁，15/20/25 分钟年兽返场，30 分钟天亮，
// 之后可以选「继续死斗」，也可以「见好就收」。数值和文案都集中在文件顶部。
import { P, E, T, M, setMode, setOpts } from './state';
import { $ } from './dom';
import { clock } from './util';
import { DF, ENAME } from './data-world';
import { note, ach, reset } from './stats';
import { panel } from './panel';
import { settle, dmgs, score } from './results';
import { finaleStart } from './finale';
import { briefHtml } from './brief';
import { cardBox, cardNote } from './card';
import { flagRow } from './flag';
import { ksOpen } from './keepsake';
import { begin, menu } from './menu';
import { poorScram } from './poor4';

// 数值表：改平衡只动这里。
export const END_CFG = {
  // grow() 在 10:00（m=10）时的值：1 + 10×0.24 + 10²×0.07 + 10³×0.02
  bossHpAt10: 30.4,
  // Boss 伤害公式 (1 + m×0.16) 在 10:00 时的分母
  bossDmgAt10: 2.6,
  dmgPerMin: 0.16,
  // 10:00 后年兽返场时间（秒）与同场妖怪
  returnTimes: [900, 1200, 1500],
  returnExtra: [[], ['xi'], ['xi', 'king']],
  preview: 5, // 返场前多少秒横幅预告
  grace: 0.5, // 时间跳变超过这么多秒视为错过，不补
  dawnAt: 1800, // 30:00 天亮
  dm: {
    bossEvery: 180, // 死斗里年兽每 3 分钟返场一次
    hpPerMin: 1.6, // 死斗里敌人和 Boss 血量每分钟乘 1.6
    dmgPerMin: 1.5, // 死斗里敌人和 Boss 伤害每分钟乘 1.5
    dashFull: 600, // 翻滚附带无敌 10 分钟后线性归零
    shieldUntil: 300, // 死斗 5 分钟后护盾不能挡
    goldUntil: 600, // 死斗 10 分钟后金身失效
  },
};

// 玩家看得到的文案：改名、改说法只动这里。
export const END_TXT = {
  preview: (names: string[]) => `${names.join('、')} ${END_CFG.preview} 秒后返场！`,
  dawnTitle: '天亮了',
  dawnLead: '守岁到天明，妖怪四散而去。',
  dmRule: '继续死斗后妖怪每分钟成倍变强，复活无效，翻滚无敌越来越短，直到倒下为止。',
  dmTag: '死斗',
  dmOverTitle: '死斗结束',
  dmOverLead: (t: string) => `死斗撑了 ${t}，倒在了妖怪的爪下。`,
  shieldOff: '护盾挡不住了',
  goldOff: '金身失灵了',
  settle: '结算本局',
  settleTitle: '本局结算',
  settleLead: '今年先守到这儿，战绩都记下了。',
  giveUp: '见好就收',
  giveUpTitle: '见好就收',
  giveUpLead: '见好就收，落袋为安。',
  restart: '再来一局',
  backMenu: '回主菜单',
  dawnContinue: '继续死斗',
};

function endState(): any {
  const p: any = P;
  if (!p.end) p.end = { done: {}, previewed: {}, dmNext: 0, dmPreview: false };
  return p.end;
}
const endAnnual = () => (P.df === DF[2] ? 'boss2' : 'boss');

// 第一次通关前的 Boss 数值完全不变；通关后的 Boss 随时间和死斗成长。
export function endBossHp(base: number, growNow: number) {
  return P.won ? base * (growNow / END_CFG.bossHpAt10) : base;
}
export function endBossDmg(base: number) {
  if (!P.won) return base;
  const m = T / 60;
  return base * ((1 + m * END_CFG.dmgPerMin) / END_CFG.bossDmgAt10);
}
export function endDmMin() {
  return P.dm ? Math.max(0, (T - P.dm) / 60) : 0;
}
export function endDmHpMul() {
  return P.dm ? Math.pow(END_CFG.dm.hpPerMin, endDmMin()) : 1;
}
export function endDmDmgMul() {
  return P.dm ? Math.pow(END_CFG.dm.dmgPerMin, endDmMin()) : 1;
}
export function endDmDmg(d: number) {
  return P.dm ? d * endDmDmgMul() : d;
}
export function endShieldOk() {
  return !(P.dm && T - P.dm >= END_CFG.dm.shieldUntil);
}
export function endGoldOk() {
  return !(P.dm && T - P.dm >= END_CFG.dm.goldUntil);
}
export function endRollInv(base: number) {
  if (!P.dm) return base;
  return base * Math.max(0, 1 - (T - P.dm) / END_CFG.dm.dashFull);
}

function endInfo(n: number, more = false) {
  return [
    ['坚持时间', clock(T)],
    ['击退', P.kills],
    ['等级', P.lv],
    ...(P.lab ? [] : [['压岁钱', `+${n}，共 ${M.money | 0}`]]),
    ...(P.daily ? [['每日得分', score()]] : []),
    ...flagRow(more),
    ...cardNote(),
    ...dmgs(),
  ];
}
export function endDawn() {
  poorScram(); // 穷神还没走就把钱还了
  const n = settle(false);
  ach('dawn');
  // 先结算记账，再演日出和拜年，演完弹面板
  const info = endInfo(n);
  finaleStart('dawn', () => {
    P.dawn = true;
    setMode('over');
    setOpts([]);
    panel(END_TXT.dawnTitle, `${END_TXT.dawnLead} ${END_TXT.dmRule}`, {
      html: briefHtml('dawn') + cardBox(),
      info,
      acts: [
        [END_TXT.dawnContinue, endEnterDm],
        ['看合影', () => ksOpen(true), 1],
        [END_TXT.giveUp, endDawnLeave, 1],
      ],
    });
  });
}
function endDawnLeave() {
  settle(false);
  reset();
  menu();
}

export function endEnterDm() {
  // 强度一律从 30 分钟起算，练功房从更晚开局也是真实强度
  P.dm = P.lab ? Math.min(T, END_CFG.dawnAt) : T;
  P.rev = 0;
  P.inv = 2;
  const s = endState();
  s.dmNext = T + END_CFG.dm.bossEvery;
  s.dmPreview = false;
  setOpts([]);
  setMode('play');
  $('panel').hidden = true;
}

export function endGiveUp() {
  const n = settle(false);
  setMode('over');
  setOpts([]);
  panel(P.won ? END_TXT.giveUpTitle : END_TXT.settleTitle, P.won ? END_TXT.giveUpLead : END_TXT.settleLead, {
    html: briefHtml('quit') + cardBox(),
    info: endInfo(n),
    acts: [
      [END_TXT.restart, () => begin(P.daily)],
      ['看合影', () => ksOpen(!!P.won), 1],
      [
        END_TXT.backMenu,
        () => {
          reset();
          menu();
        },
        1,
      ],
    ],
  });
}

// 暂停里的主动结算：普通阶段叫「结算本局」，无尽阶段叫「见好就收」，都先弹战绩面板
export function endPauseAct(): any[] {
  return [[P.won ? END_TXT.giveUp : END_TXT.settle, endGiveUp, 1]];
}

// 每帧推进无尽阶段；spawnBoss 由 spawn.ts 传入，避免模块循环依赖。
export function endlessTick(dt: number, spawnBoss: (k: string, keep?: boolean) => any) {
  if (!P.won || P.winT > 0) return; // 先弹通关结算，再谈天亮
  const s = endState();
  if (P.dm) {
    // 到点后护盾和金身直接消失，画面上不再显示成有效
    if (P.sh && !endShieldOk()) {
      P.sh = 0;
      note(END_TXT.shieldOff, 28);
    }
    if (P.bf.gold && !endGoldOk()) {
      delete P.bf.gold;
      note(END_TXT.goldOff, 28);
    }
    // 死斗：现有敌人连续变强（新生成的由 add / bossIn 按当时倍率计算）。
    const kh = Math.pow(END_CFG.dm.hpPerMin, dt / 60);
    const kd = Math.pow(END_CFG.dm.dmgPerMin, dt / 60);
    for (const e of E) {
      if (e.hp <= 0) continue;
      e.mhp *= kh;
      e.hp *= kh;
      e.dmg *= kd;
    }
  }
  if (!P.dawn && !P.dm && T >= END_CFG.dawnAt) {
    endDawn();
    return;
  }
  if (P.labNoSpawn) return;
  const wt = P.wonAt ?? 0;
  if (!P.dm) {
    for (let i = 0; i < END_CFG.returnTimes.length; i++) {
      if (s.done[i]) continue;
      const at = END_CFG.returnTimes[i];
      if (wt > at || T > at + END_CFG.grace) {
        s.done[i] = 1;
        continue;
      }
      if (!s.previewed[i] && T >= at - END_CFG.preview && T < at) {
        s.previewed[i] = 1;
        const names = [endAnnual(), ...END_CFG.returnExtra[i]].map(k => ENAME[k] || k);
        note(END_TXT.preview(names), 30);
      }
      if (T >= at) {
        s.done[i] = 1;
        const annual = endAnnual();
        for (const k of [...END_CFG.returnExtra[i], annual]) {
          const b = spawnBoss(k, true);
          if (k === annual) b.ret = 1;
        }
      }
    }
    return;
  }
  // 死斗：年兽每 3 分钟返场一次。
  if (!s.dmNext) s.dmNext = P.dm + END_CFG.dm.bossEvery;
  if (!s.dmPreview && T >= s.dmNext - END_CFG.preview && T < s.dmNext) {
    s.dmPreview = true;
    note(END_TXT.preview([ENAME[endAnnual()]]), 30);
  }
  if (T >= s.dmNext) {
    if (T <= s.dmNext + END_CFG.grace) {
      const annual = endAnnual();
      const b = spawnBoss(annual, true);
      b.ret = 1;
    }
    s.dmNext += END_CFG.dm.bossEvery;
    while (s.dmNext <= T) s.dmNext += END_CFG.dm.bossEvery;
    s.dmPreview = false;
  }
}
