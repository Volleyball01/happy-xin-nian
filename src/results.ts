// 暂停和结算
import { mode, setMode, P, BS, T, setOpts, M } from './state';
import { $ } from './dom';
import { BOSS_AT, clock, pct } from './util';
import { WP } from './data-gear';
import { SRC } from './data-world';
import { save } from './save';
import { reset, pw, luck, crit, speed, maxChg, rollCd, armor, ach } from './stats';
import { panel } from './panel';
import { dayKey, begin, menu } from './menu';

export const dmgs = () =>
  Object.keys(P.dmg)
    .sort((a, b) => P.dmg[b] - P.dmg[a])
    .map(k => [
      WP[k] ? (P.evo[k] ? WP[k].ev : WP[k].n + (P.wp[k] ? ` ${P.wp[k]} 级` : '')) : SRC[k] || k,
      Math.round(P.dmg[k]).toLocaleString() + ' 伤害',
    ]);
export function pause() {
  if (mode === 'play') {
    setMode('pause');
    setOpts([]);
    panel('歇一会儿', '', {
      info: [
        ['生命', `${Math.ceil(P.hp)} / ${Math.round(P.mhp)}`],
        ['伤害', pct(pw())],
        ['移速', pct(speed() / 160)],
        ['暴击率', pct(crit())],
        ['受到伤害', pct(armor())],
        ['翻滚', `${maxChg()} 次，冷却 ${rollCd().toFixed(1)} 秒`],
        ['幸运', pct(luck())],
        ...dmgs(),
      ],
      acts: [
        ['继续', pause],
        [
          '重新开始',
          () => {
            settle(false);
            begin(P.daily);
          },
          1,
        ],
        [
          '回主菜单',
          () => {
            settle(false);
            reset();
            menu();
          },
          1,
        ],
      ],
    });
  } else if (mode === 'pause') {
    setMode('play');
    $('panel').hidden = true;
    P.inv = Math.max(P.inv, 0.6);
  }
}
export function pay() {
  // 把本局铜钱换成压岁钱，只发新增部分
  const all = Math.round((P.money + P.bossK * 20 + T / 12) * P.df.coin),
    n = Math.max(0, all - P.paid);
  P.paid = Math.max(P.paid, all);
  M.money += n;
  save();
  return n;
}
export const score = () => P.kills + P.lv * 30 + P.cai * 200 + P.bossK * 800 + (P.won ? 3000 : 0);
export function settle(win) {
  const n = pay(),
    b = M.best[M.df] || { t: 0, k: 0, w: 0 },
    di = M.df;
  if (P.daily) {
    if (M.day.d !== dayKey() || score() > M.day.s) M.day = { d: dayKey(), s: score() };
  } else M.best[di] = { t: Math.max(b.t, T), k: Math.max(b.k, P.kills), w: b.w + (win ? 1 : 0) };
  if (P.kills >= 1e4) ach('kill');
  if (win) {
    ach('win');
    if (di === 1) ach('hard');
    if (di === 2) {
      ach('hard');
      ach('night');
    }
    if (!P.rolls) ach('noroll');
    if (P.maxW === 1) ach('one');
  }
  save();
  return n;
}
export function over(win) {
  setMode('over');
  setOpts([]);
  const n = settle(win);
  const info = [
    ['坚持时间', clock(T)],
    ['击退', P.kills],
    ['等级', P.lv],
    ['压岁钱', `+${n}，共 ${M.money | 0}`],
    ...(P.daily ? [['每日得分', score()]] : []),
    ...dmgs(),
  ];
  const cp = P.daily
    ? [
        [
          '复制战绩',
          e => {
            const t = `《年兽来了》每日一局 ${dayKey()}：${score()} 分，撑了 ${clock(T)}，击退 ${P.kills}`;
            navigator.clipboard
              ?.writeText(t)
              .then(() => {
                e.target.textContent = '已复制';
              })
              .catch(() => {
                e.target.textContent = t;
              });
          },
          1,
        ],
      ]
    : [];
  const boss = BS.find(q => q.fin),
    left = boss && Math.ceil((boss.hp / boss.mhp) * 100);
  if (win)
    panel('过年好', '年兽被赶跑了，全村放鞭炮庆祝。', {
      info,
      acts: [
        [
          '继续无尽模式',
          () => {
            setMode('play');
            $('panel').hidden = true;
            P.inv = 2;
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
          ...cp,
        ],
      },
    );
}
