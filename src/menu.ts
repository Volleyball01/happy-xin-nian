// 开局和主菜单
import { fullEntry } from './fullsave';
import { setMode, P, setOpts, rn, setRn, M, hadSave } from './state';
import { $, touch, canFs } from './dom';
import { handTip, ctlHtml, turnHtml, canTurn, turnTo, turnAskDue, TURN_FAIL } from './controls';
import { teachBegin, teachHtml } from './teach';
import { tiClick, tiDress, tiHid, tiMark, tiPick, tiReset, tiSeen, tiTurn, tiWho, titleLeave } from './title';
import { galHtml, galClick, galDress } from './gallery';
import { qualHtml } from './quality-ui';
import { clock } from './util';
import { icon } from './sprites';
import { WP } from './data-gear';
import { CH, DF, META } from './data-world';
import { audio } from './audio';
import { save, savePart, syncSave, saveFlag, mul, shuf, hasLabSnap } from './save';
import { reset, note } from './stats';
import { quipTrigger } from './quips';
import { slots } from './hud';
import { panel, close, take, ask } from './panel';
import { wOpt, haveW } from './upgrades';
import { labSetup, labExit } from './lab';
import { ZOO, zdIcon, zdKeys, zdNorm, zdOpen } from './zodiac';
import { flagBegin, flagEntry, flagLead, flagPage } from './flag';
import { leftSpawn } from './leftover';
import { cardApply, cardCopy, cardPage, cardWhat } from './card';
import { roleNew } from './roles';
import { svPage } from './savecode';
import { guidePage } from './guide';
import { yhNow, yhOpen, yhPage } from './shoplist';
import { tipHtml } from './advice';
import { MAP_N, MAP_TIP, mapNorm, mapStart } from './map';

export const dayKey = () => {
  const d = new Date();
  return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
};
export function begin(daily, card?: { w: string; g: string }) {
  audio();
  titleLeave();
  if (P && P.lab) labExit();
  daily = daily === true;
  const s = dayKey();
  setRn(
    daily ? { ev: mul(s), en: mul(s + 7), up: mul(s + 99) } : { ev: Math.random, en: Math.random, up: Math.random },
  );
  reset(daily);
  if (daily) P.day = s;
  else {
    mapStart(M.map); // 每日一局固定在老家院子，人人一样
    leftSpawn(); // 上一局的剩菜
  }
  flagBegin(daily);
  if (card) cardApply(card);
  quipTrigger('start');
  slots();
  teachBegin(daily);
  const pick = () => {
    if (P.ch === 'smith') {
      P.wp.ironI = (P.wp.ironI || 0) + 1;
      P.maxW = Math.max(P.maxW, Object.keys(P.wp).length);
      M.seen.ironI = 1;
      P.pend++; // 拜年帖里的财神可能已经送了一次
      slots();
      close();
      note('撑过 10 分钟');
      return;
    }
    ask(
      '选起手武器',
      daily
        ? '每日一局：所有人今天开局相同'
        : card
          ? `拜年帖送来${cardWhat(card.w, card.g)}，再挑一件`
          : flagLead() || '它会自动攻击，你只管走位',
      shuf(
        Object.keys(WP).filter(k => haveW(k) && !P.wp[k]),
        rn.up,
      )
        .slice(0, 3)
        .map(k => {
          const o = wOpt(k),
            f = o.go;
          o.go = () => {
            f();
            note('撑过 10 分钟');
          };
          return o;
        }),
      {
        acts: [
          [
            '返回',
            () => {
              reset();
              menu();
            },
            1,
          ],
        ],
      },
    );
  };
  // 手机上第一次开局先问横着还是竖着玩；老玩家也问这一次，以后不再问
  if (turnAskDue() && !P.lab) turnAsk(pick);
  else pick();
}
// 手机第一次开局前问一句横竖屏。能转屏的浏览器直接转好并全屏；转不了的（iPhone、多数 App 里打开的）说清怎么转。
// 一问就记下（刷新也不再问）；选了方向要等浏览器真转好，被拒绝就当场说怎么手动转，玩家点了再往下走
function turnAsk(then: () => void) {
  M.turnAsk = 1;
  savePart('turnAsk');
  const opt = (n: string, d: string, go: () => void) => ({ k: 'wind', n, d, go: () => (go(), then()) });
  const keep = opt('就这样', '以后在“更多 → 操作设置”也能换', () => {});
  const by = (to: 'portrait' | 'landscape') => async () => {
    // 等浏览器转屏时挂一块“正在转屏”，挡住选项防止连点；面板换了号，take 就不会顺手关掉它
    ask('正在转屏…', '浏览器问要不要全屏时，点允许', []);
    if (await turnTo(to)) return then();
    ask('没能自动转屏', `${TURN_FAIL}。${to === 'landscape' ? '' : '竖着也照常能玩'}`, [
      { k: 'wind', n: '好了，开始', d: '以后在“更多 → 操作设置”也能换', go: then },
    ]);
  };
  if (canTurn())
    return ask('横着玩还是竖着玩？', '选了会顺带全屏，画面更大', [
      { k: 'wind', n: '竖着玩', d: '一只手就能玩', go: by('portrait') },
      { k: 'wind', n: '横着玩', d: '看得更宽，两只手拿', go: by('landscape') },
      keep,
    ]);
  ask('想横着玩？', '关掉手机的方向锁定，再把手机转过来就行。竖着也能玩', [keep]);
}
export const cost = k => 50 * ((M.up[k] || 0) + 1);
// 图鉴内容；all 为真时不管有没有见过都显示（练功房的全图鉴）
export const dexHtml = (all?) => galHtml(all);
// 主菜单上的一排生肖：打完过一局才出现，记住上次选的，直接点开始就行
function zdPick() {
  if (!zdOpen()) return '';
  const z = zdNorm(M.zo),
    btn = (k, img, n) =>
      `<button type="button" data-zo="${k}" class="${z === k ? 'on' : ''}" aria-label="生肖：${n}">${img}<b>${n}</b></button>`;
  return `<div class="zds">${btn('', '<i></i>', '不带')}${zdKeys
    .map(k => btn(k, `<img alt="" src="${icon(zdIcon(k))}">`, ZOO[k].n))
    .join('')}</div><p class="zdd">${
    z ? `<b>${ZOO[z].s}</b>：${ZOO[z].d(0)}。平时${ZOO[z].p()}` : '带一个生肖，大招会在醒狮吼后面多接一招'
  }</p>`;
}
// 选地图：三张都直接能玩，记住上次选的
function mapPick() {
  const m = mapNorm(M.map);
  return `<div class="maps" role="group" aria-label="选地图">${Object.keys(MAP_N)
    .map(
      k =>
        `<button type="button" data-map="${k}" class="${m === k ? 'on' : ''}"><i class="tith" data-th="${k}"></i><b>${MAP_N[k]}</b></button>`,
    )
    .join('')}</div>${m ? `<p class="zdd">${MAP_TIP[m]}</p>` : ''}`;
}
export function menu(pg = 'main') {
  if (hasLabSnap()) labExit(); // 任何出口回主菜单，都先还原正式存档
  setMode('menu');
  setOpts([]);
  let h = '';
  if (pg === 'main') {
    const nw = hadSave && M.logVer !== __GAME_VER__,
      see = tiSeen(),
      b = M.best[M.df],
      dd = M.day.d === dayKey() ? `今日 ${M.day.s} 分` : '',
      df = `<div class="seg" role="group" aria-label="选难度">${DF.map((d, i) => `<button type="button" data-df="${i}" class="${M.df === i ? 'on' : ''}">${d.n}</button>`).join('')}</div>`;
    h = `<button class="ver" data-log="1" type="button" aria-label="查看更新日志">v${__GAME_VER__}${nw ? '<i class="new">新</i>' : ''}</button>${tiWho()}${tiPick(mapPick(), df, zdPick())}`;
    panel('年兽来了', touch ? handTip() : 'WASD 移动，空格翻滚，Q 放大招' + (canFs ? '，F 全屏' : ''), {
      html: h,
      home: true,
      info: [
        ['压岁钱', M.money | 0],
        ...(b
          ? [[DF[M.df].n + '最好成绩', `${clock(b.t)}，击退\u00a0${b.k}${b.w ? `，通关\u00a0${b.w}\u00a0次` : ''}`]]
          : []),
      ],
      acts: [
        // 正看着没解锁的角色时说清楚是谁上场
        [M.own[see] ? '开始守岁' : `用${CH[M.ch].n}开始`, begin],
        ['每日一局', () => begin(true), 1, { i: 'clock', s: dd }],
        ['图鉴', () => menu('dex'), 1, { i: 'papercut' }],
        ['庙会商店', () => menu('shop'), 1, { i: 'stall' }],
        ['练功房', () => labSetup(), 1, { i: 'gong' }],
        ['攻略', () => menu('guide'), 1, { i: 'acct', more: 1 }],
        ...(yhOpen() ? [['年货单', () => menu('yh'), 1, { i: 'bowl', more: 1, s: yhNow() ? '带着' : '' }]] : []),
        ['成就', () => menu('ach'), 1, { i: 'hbBang', more: 1 }],
        ...flagEntry(() => menu('flag')).map(a => [...a, { i: 'fctag', more: 1 }]),
        ['收拜年帖', () => menu('card'), 1, { i: 'hongbao', more: 1 }],
        ['存档备份', () => menu('save'), 1, { i: 'lock', more: 1 }],
        ['操作设置', () => menu('ctl'), 1, { i: 'wind', more: 1 }],
        ['更新日志', () => menu('log'), 1, { i: 'couplet', more: 1, s: nw ? '有新的' : '' }],
        ...fullEntry(),
      ],
    });
    tiDress();
  } else tiReset();
  if (pg === 'shop') {
    h = `<div class="lst">${Object.keys(META)
      .map(k => {
        const L = M.up[k] || 0,
          m = L >= 5;
        return `<button data-up="${k}" ${m || M.money < cost(k) ? 'disabled' : ''}><b>${META[k][0]} ${L}/5</b><span>${META[k][1]}</span><em>${m ? '已满' : cost(k) + ' 压岁钱'}</em></button>`;
      })
      .join('')}
    ${Object.keys(WP)
      .filter(k => WP[k].cost)
      .map(
        k =>
          `<button data-wp="${k}" ${M.wp[k] || M.money < WP[k].cost ? 'disabled' : ''}><b>武器：${WP[k].n}</b><span>${WP[k].d}</span><em>${M.wp[k] ? '已解锁' : WP[k].cost + ' 压岁钱'}</em></button>`,
      )
      .join('')}</div>`;
    panel('庙会商店', `你有 ${M.money | 0} 压岁钱，每局打完都会攒`, {
      html: h,
      back: () => menu(),
      acts: [['返回', () => menu()]],
    });
  }
  if (pg === 'flag')
    panel('立个 flag', '挑一个目标：做到了多拿压岁钱，没做到不扣。每日一局不算', {
      html: flagPage(DF[M.df].coin),
      back: () => menu(),
      acts: [['返回', () => menu()]],
    });
  if (pg === 'ctl')
    panel(
      '操作设置',
      touch ? '按住画面任何地方拖动都能走，哪只手都行' : 'WASD 或方向键移动，空格翻滚，Q 放大招，M 开关声音，P 暂停',
      {
        html: ctlHtml() + turnHtml() + qualHtml() + tipHtml() + teachHtml(),
        back: () => menu(),
        acts: [['返回', () => menu()]],
      },
    );
  if (pg === 'guide') guidePage();
  if (pg === 'yh') yhPage();
  if (pg === 'card') cardPage();
  if (pg === 'save') svPage();
  if (pg === 'dex' || pg === 'ach') {
    panel(pg === 'ach' ? '成就' : '图鉴', '', { html: galHtml(false, pg === 'ach'), back: () => menu() });
    galDress();
  }
  if (pg === 'log') {
    if (M.logVer !== __GAME_VER__) {
      M.logVer = __GAME_VER__;
      savePart('logVer');
    }
    const lg = $('log');
    panel('更新日志', '', { html: lg ? lg.innerHTML : '', back: () => menu(), acts: [['返回', () => menu()]] });
  }
}
$('menu').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (
    d.lab !== undefined ||
    d.qual !== undefined ||
    d.hand ||
    d.turn ||
    d.full ||
    d.gd ||
    d.yh ||
    d.tip !== undefined ||
    d.teach
  )
    return;
  if (galClick(b) || tiClick(d)) return;
  tiMark(d);
  if (d.copy) {
    cardCopy(b);
    return;
  }
  if (d.flag !== undefined) {
    M.flag = d.flag;
    saveFlag();
    menu();
    return;
  }
  if (d.log) {
    menu('log');
    return;
  }
  syncSave();
  // 另一个标签页刚花过钱或已经买了：按最新的重画
  if ((d.up && ((M.up[d.up] || 0) >= 5 || M.money < cost(d.up))) || (d.wp && (M.wp[d.wp] || M.money < WP[d.wp].cost)))
    return menu('shop');
  // 换角色：解锁过的直接选中，没解锁的只是看看
  if (d.see) {
    const k = tiTurn(d.see);
    if (!k || k === M.ch) return menu();
    M.ch = k;
    P.ch = k;
    roleNew(k);
  }
  if (d.ch) {
    if (tiHid(d.ch)) {
      $('menu').querySelector('.cd').textContent = CH[d.ch].hide;
      return;
    }
    if (!M.own[d.ch]) {
      if (M.money < CH[d.ch].cost) {
        $('menu').querySelector('.cd').textContent =
          `${CH[d.ch].n}：${CH[d.ch].d}。还差 ${Math.ceil(CH[d.ch].cost - M.money)} 压岁钱`;
        return;
      }
      M.money -= CH[d.ch].cost;
      M.own[d.ch] = 1;
    }
    M.ch = d.ch;
    P.ch = d.ch;
    roleNew(d.ch);
  }
  if (d.zo !== undefined) M.zo = zdNorm(d.zo);
  if (d.df) M.df = +d.df;
  if (d.map !== undefined) M.map = mapNorm(d.map);
  if (d.up) {
    M.money -= cost(d.up);
    M.up[d.up] = (M.up[d.up] || 0) + 1;
  }
  if (d.wp) {
    M.money -= WP[d.wp].cost;
    M.wp[d.wp] = 1;
  }
  save();
  menu(d.up || d.wp ? 'shop' : 'main');
};
$('opts').onclick = e => {
  const b = e.target.closest('.opt');
  if (b) take(+b.dataset.i);
};
