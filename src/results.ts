// 暂停和结算
import { fullBack } from './controls';
import { mode, setMode, P, BS, T, setOpts, M } from './state';
import { $ } from './dom';
import { BOSS_AT, clock, pct } from './util';
import { WP, evoName } from './data-gear';
import { SRC } from './data-world';
import { save, syncSave } from './save';
import { reset, ach, guard, runRecord } from './stats';
import { pauseBoard } from './pause-board';
import { panel } from './panel';
import { dayKey, begin, menu } from './menu';
import { labOpen, labResume, labReconfig, labToMenu, labIsOpen } from './lab';
import { endPauseAct, END_TXT } from './endless';
import { finaleSkip, finaleStart } from './finale';
import { cpNames } from './couplet';
import { happenStop } from './happen';
import { flagSettle, flagRow } from './flag';
import { leftPack } from './leftover';
import { briefHtml } from './brief';
import { cardBox, cardNote } from './card';
import { pcStop } from './papercut';
import { rivalStop } from './rival';
import { pcInfo } from './papercut-draw';
import { festClear } from './door';
import { zdSrc } from './zodiac';
import { lfOn, lfSkip, lfStart } from './lantern';
import { ksOpen } from './keepsake';
import { cubCount, cubCard } from './cub';
import { payTotal } from './money';
import { poorSettle } from './poor4';

export const dmgs = () => {
  const sum = Object.values(P.dmg as Record<string, number>).reduce((a, b) => a + b, 0) || 1,
    cp = cpNames();
  return [
    ...(cp ? [['春联', cp]] : []),
    ...Object.keys(P.dmg)
      .sort((a, b) => P.dmg[b] - P.dmg[a])
      .map(k => [
        WP[k]
          ? P.evo[k]
            ? evoName(k, P.evo[k])
            : WP[k].n + (P.wp[k] ? ` ${P.wp[k]} 级` : '')
          : (k === 'ult' && zdSrc()) || SRC[k] || k,
        `${Math.round(P.dmg[k]).toLocaleString()} 伤害，占 ${pct(P.dmg[k] / sum)}`,
      ]),
  ];
};
export function pause() {
  if (mode === 'play') {
    if (P.winT > 0) finaleStart(); // 刚赢就切后台、关网页：先把成绩存下来
    if (lfOn()) {
      setMode('pause');
      setOpts([]);
      panel('歇一会儿', '已经过关啦，成绩记好了。', {
        acts: [
          ['接着逛', pause],
          ['结束巡游', () => lfSkip(true), 1],
        ],
      });
      return;
    }
    if (P.lab && !(P.winT > 0)) {
      labOpen();
      return;
    }
    setMode('pause');
    setOpts([]);
    panel('歇一会儿', '', {
      html: pauseBoard(),
      // 跨年演出中已经赢了，只给继续和直接看结算，免得按成没通关
      acts:
        P.winT > 0
          ? [
              ['继续', pause],
              ['直接看结算', () => finaleSkip(true), 1],
            ]
          : [
              ['继续', pause],
              [
                '重新开始',
                () => {
                  settle(false);
                  begin(P.daily);
                },
                1,
              ],
              ...endPauseAct(),
            ],
    });
  } else if (mode === 'pause') {
    if (P.lab && !lfOn() && labIsOpen()) {
      labResume();
      return;
    }
    fullBack();
    setMode('play');
    $('panel').hidden = true;
    guard();
  }
}
export function pay() {
  syncSave();
  poorSettle();
  // 把本局铜钱换成压岁钱，只发新增部分；年货摊花掉的按八成也算
  const all = payTotal(P.money, P.shopSpent || 0, P.bossK * 20 + T / 12, P.df.coin),
    n = Math.max(0, all - P.paid);
  P.paid = Math.max(P.paid, all);
  M.money += n;
  save();
  return n;
}
export const score = () => P.kills + P.lv * 30 + P.cai * 200 + P.bossK * 800 + (P.won ? 3000 : 0);
export function settle(win, bossDeath = false) {
  if (P.lab) return 0;
  syncSave();
  const n = pay(),
    b = M.best[M.df] || { t: 0, k: 0, w: 0 },
    di = M.df;
  if (P.daily) {
    // 按开局那天记；跨过零点的旧局不覆盖新一天的成绩
    const d = P.day || dayKey(),
      old = M.day.d || 0;
    if (d > old || (d === old && score() > M.day.s)) M.day = { d, s: score() };
  } else M.best[di] = { t: Math.max(b.t, T), k: Math.max(b.k, P.kills), w: b.w + (win ? 1 : 0) };
  if (P.kills >= 1e4) ach('kill');
  if (win) {
    cubCount(); // 隐藏角色
    save(); // 先落盘：后面的成就会重新读档，别把刚记的成绩和解锁冲掉
    ach('win');
    if (di === 1) ach('hard');
    if (di === 2) {
      ach('hard');
      ach('night');
    }
    if (!P.rolls) ach('noroll');
    if (P.maxW === 1) ach('one');
  }
  flagSettle(!!win);
  leftPack();
  runRecord(!!win, !!bossDeath);
  save();
  return n;
}
export function over(win) {
  happenStop();
  pcStop();
  rivalStop();
  festClear();
  setMode('over');
  setOpts([]);
  const lab = !!P.lab;
  const bossDeath = !win && !P.won && BS.some(b => b.fin);
  // 跨年演出开头已经结算过
  const n = P.winPay ?? settle(win, bossDeath);
  P.winPay = undefined;
  const info = [
    ['坚持时间', clock(T)],
    ['击退', P.kills],
    ['等级', P.lv],
    ...(lab ? [] : [['压岁钱', `+${n}，共 ${M.money | 0}`]]),
    ...(P.shopSpent > 0 && !lab ? [['年货摊花掉', `${Math.round(P.shopSpent)}，其中 80% 算进压岁钱`]] : []),
    ...flagRow(win),
    ...cardNote(),
    ...(P.daily ? [['每日得分', score()]] : []),
    ...pcInfo(),
    ...dmgs(),
  ];
  if (lab) {
    panel(
      win ? '练完了' : '被妖怪抓走了',
      win ? '练功房不计成绩。' : '练功房不计成绩。' + (P.won ? '无尽模式到此为止，已经通关啦。' : ''),
      {
        info,
        acts: [
          ['重新配置', labReconfig],
          ['看合影', () => ksOpen(win), 1],
          ['回主菜单', labToMenu, 1],
        ],
      },
    );
    return;
  }
  const cp = P.daily
    ? [
        [
          '复制战绩',
          e => {
            const t = `《年兽来了》每日一局 ${P.day || dayKey()}：${score()} 分，撑了 ${clock(T)}，击退 ${P.kills}`;
            const fail = () => {
              e.target.textContent = t; // 复制不了就把文字摆出来，长按或截图
            };
            const p = navigator.clipboard?.writeText(t);
            if (!p) return fail();
            p.then(() => {
              e.target.textContent = '已复制';
            }).catch(fail);
          },
          1,
        ],
      ]
    : [];
  // 整段演出跳过去了、或者选了直接看结算的，这里还能去逛
  const lf =
    win && !P.lfSeen
      ? [
          [
            '看元宵巡游',
            () => {
              P.winPay = n; // 结过账了，回来别再算一次
              lfStart(() => over(true));
            },
            1,
          ],
        ]
      : [];
  const pic = [['看合影', () => ksOpen(win), 1]];
  const html = briefHtml(win ? 'win' : 'dead') + (win ? cubCard() : '') + cardBox();
  const boss = BS.find(q => q.fin),
    left = boss && Math.ceil((boss.hp / boss.mhp) * 100);
  if (win)
    panel('过年好', '年兽被赶跑了，全村放鞭炮、端饺子庆祝。', {
      html,
      info,
      acts: [
        [
          '接着守岁',
          () => {
            setMode('play');
            $('panel').hidden = true;
            P.inv = 2.5;
          },
        ],
        [
          '回主菜单',
          () => {
            reset();
            menu();
          },
          1,
        ],
        ...pic,
        ...lf,
        ...cp,
      ],
    });
  else if (P.dm)
    panel(END_TXT.dmOverTitle, END_TXT.dmOverLead(clock(T - P.dm)), {
      html,
      info,
      acts: [
        ['再来一局', () => begin(P.daily)],
        [
          '回主菜单',
          () => {
            reset();
            menu();
          },
          1,
        ],
        ...pic,
        ...cp,
      ],
    });
  else
    panel(
      '被妖怪抓走了',
      P.won
        ? '无尽模式到此为止，已经通关啦。'
        : left
          ? left <= 15
            ? `就差最后一口气，${boss.n}只剩 ${left}% 的血。`
            : `${boss.n}还剩 ${left}% 的血。`
          : `离年兽现身还有 ${clock(BOSS_AT - T)}。`,
      {
        html,
        info,
        acts: [
          ['再来一局', () => begin(P.daily)],
          [
            '回主菜单',
            () => {
              reset();
              menu();
            },
            1,
          ],
          ...pic,
          ...cp,
        ],
      },
    );
}
