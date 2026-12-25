// 开局和主菜单
import { FOES, FOE_EXTRA } from './foes-data';
import { setMode, P, setOpts, rn, setRn, M, hadSave } from './state';
import { $, touch, canFs } from './dom';
import { handTip, ctlHtml, turnHtml } from './controls';
import { qualHtml } from './quality-ui';
import { clock } from './util';
import { icon } from './sprites';
import { WP, PS, SK, UP, SY } from './data-gear';
import { FOOD, ITEM, GOD, CH, DF, META, ACH, ENAME } from './data-world';
import { audio } from './audio';
import { save, savePart, syncSave, saveFlag, mul, shuf, hasLabSnap } from './save';
import { reset, note } from './stats';
import { quipTrigger } from './quips';
import { slots } from './hud';
import { panel, close, take, ask } from './panel';
import { wOpt, haveW } from './upgrades';
import { labSetup, labExit } from './lab';
import { CP_B, CP_L, CP_U, cpTextL, cpTextU } from './couplet';
import { happenDex } from './happen';
import { ZOO, zdIcon, zdKeys, zdNorm, zdOpen } from './zodiac';
import { flagBegin, flagEntry, flagLead, flagPage } from './flag';
import { leftSpawn } from './leftover';
import { cardApply, cardCopy, cardPage, cardWhat } from './card';
import { roleNew, roleDex } from './roles';
import { svPage } from './savecode';
import { MAP_N, MAP_TIP, mapNorm, mapStart } from './map';

// 还没解锁的隐藏角色：只给一句提示
const chHid = (k: string) => CH[k].hide && !M.own[k];

export const dayKey = () => {
  const d = new Date();
  return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
};
export function begin(daily, card?: { w: string; g: string }) {
  audio();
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
}
export const cost = k => 50 * ((M.up[k] || 0) + 1);
// 图鉴内容；all 为真时不管有没有见过都显示（练功房的全图鉴）
export function dexHtml(all?) {
  const it = (k, n, d, ok, tip = '') =>
      `<div class="${ok ? '' : 'no'}"><img alt="" src="${icon(k)}"><b>${ok ? n : '？？？'}</b><span>${ok ? d : tip}</span></div>`,
    how = k =>
      k === 'boss2'
        ? '噩梦难度打败年兽后现身'
        : ENAME[k]
          ? '遇到一次就点亮'
          : WP[k]
            ? '拿到一次就点亮'
            : '吃到或捡到一次就点亮',
    S = M.seen;
  return `<h2>成就（每个奖 100 压岁钱）</h2><div class="dex a">${Object.keys(ACH)
    .map(k => {
      const on = all || M.ach[k],
        hid = ACH[k][2];
      return `<div class="${on ? '' : 'no'}"><b>${hid && !on ? '？？？' : ACH[k][0]}</b><span>${hid && !on ? '隐藏成就' : ACH[k][1]}</span></div>`;
    })
    .join('')}</div>
    <h2>连携（两件武器都到 3 级）</h2><div class="dex a">${SY.map(s => `<div><b>${s[2]}</b><span>${WP[s[0]].n} + ${WP[s[1]].n}：${s[3]}</span></div>`).join('')}</div>
    <h2>春联（捡红纸，自己配）</h2><div class="dex a">${[
      ...Object.keys(CP_U).map(k => ['上联', CP_U[k].s, cpTextU(k, 1, '')]),
      ...Object.keys(CP_L).map(k => ['下联', CP_L[k].s, cpTextL(k, 1)]),
      ...Object.keys(CP_B).map(k => ['横批', CP_B[k].s, CP_B[k].d()]),
    ]
      .map(([a, b, c]) => `<div><b>${b}</b><span>${a}：${c}</span></div>`)
      .join('')}</div>
    <h2>角色</h2><div class="dex a ch">${Object.keys(CH)
      .map(k =>
        chHid(k) && !all
          ? `<div class="no"><img alt="" src="${icon(k)}"><b>？？？</b><span>${CH[k].hide}</span></div>`
          : `<div><img alt="" src="${icon(k)}"><b>${CH[k].n}</b><span>${k === 'dragon' || k === 'chef' || k === 'cub' ? '' : `${CH[k].d}。`}${roleDex(k)}${k === 'dragon' || k === 'chef' || k === 'cub' ? `。生命 ${CH[k].hp}` : ''}</span></div>`,
      )
      .join('')}</div>
    <h2>妖怪</h2><div class="dex">${Object.keys(ENAME)
      .map(k => it(k, ENAME[k], ({ ...FOES, ...FOE_EXTRA } as any)[k]?.d || '', all || S[k], how(k)))
      .join('')}</div>
    <h2>武器</h2><div class="dex">${Object.keys(WP)
      .map(k =>
        it(
          k,
          WP[k].n,
          `配${PS[WP[k].pair].n}进化成${WP[k].ev}${WP[k].ev2 ? `或${WP[k].ev2}` : ''}`,
          all || S[k],
          how(k),
        ),
      )
      .join('')}</div>
    <h2>神明</h2><div class="dex">${Object.keys(GOD)
      .map(k => it(k, GOD[k].n, GOD[k].d, all || M.god[k], '请神明时选它一次'))
      .join('')}</div>
    <h2>生肖（开局选一个，大招多一招）</h2><div class="dex a zd">${zdKeys
      .map(
        k =>
          `<div><img alt="" src="${icon(zdIcon(k))}"><b>${ZOO[k].n} · ${ZOO[k].s}</b><span>${ZOO[k].d(0)}。平时：${ZOO[k].p()}</span></div>`,
      )
      .join('')}</div>
    ${happenDex(all)}
    <h2>补给和道具</h2><div class="dex">${Object.entries({ ...FOOD, ...ITEM })
      .map(([k, v]) => it(k, v[1], v[2], all || S[k], how(k)))
      .join('')}</div>${
      all
        ? `<h2>宝物</h2><div class="dex">${Object.keys(PS)
            .map(k => it(k, PS[k].n, PS[k].d, 1))
            .join('')}</div><h2>身手</h2><div class="dex">${Object.keys(SK)
            .map(k => it(k, SK[k].n, SK[k].d(0), 1))
            .join('')}</div><h2>小属性</h2><div class="dex">${Object.keys(UP)
            .map(k => it(k, UP[k].n, UP[k].d, 1))
            .join('')}</div>`
        : ''
    }`;
}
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
  return `<div class="seg maps" role="group" aria-label="选地图">${Object.keys(MAP_N)
    .map(k => `<button type="button" data-map="${k}" class="${m === k ? 'on' : ''}">${MAP_N[k]}</button>`)
    .join('')}</div>${m ? `<p class="zdd">${MAP_TIP[m]}</p>` : ''}`;
}
export function menu(pg = 'main') {
  if (hasLabSnap()) labExit(); // 任何出口回主菜单，都先还原正式存档
  setMode('menu');
  setOpts([]);
  let h = '';
  if (pg === 'main') {
    const c = CH[M.ch],
      nw = hadSave && M.logVer !== __GAME_VER__;
    h = `<button class="ver" data-log="1" type="button" aria-label="查看更新日志">v${__GAME_VER__}${nw ? '<i class="new">新</i>' : ''}</button><div class="chs">${Object.keys(
      CH,
    )
      .map(
        k =>
          `<button data-ch="${k}" class="${M.ch === k ? 'on' : ''} ${chHid(k) ? 'hid' : M.own[k] ? '' : 'lk'}"><img alt="" src="${icon(k)}"><b>${chHid(k) ? '？？？' : CH[k].n}</b><small>${M.own[k] || chHid(k) ? '' : CH[k].cost + ' 压岁钱'}</small></button>`,
      )
      .join('')}</div><p class="cd">${c.d}</p>
    <div class="seg">${DF.map((d, i) => `<button data-df="${i}" class="${M.df === i ? 'on' : ''}">${d.n}</button>`).join('')}</div>${mapPick()}${zdPick()}`;
    const b = M.best[M.df],
      dd = M.day.d === dayKey() ? `今日 ${M.day.s} 分` : '';
    panel('年兽来了', touch ? handTip() : 'WASD 移动，空格翻滚，Q 放大招' + (canFs ? '，F 全屏' : ''), {
      html: h,
      info: [
        ['压岁钱', M.money | 0],
        ...(b ? [[DF[M.df].n + '最好成绩', `${clock(b.t)}，击退 ${b.k}${b.w ? `，通关 ${b.w} 次` : ''}`]] : []),
      ],
      acts: [
        ['开始守岁', begin],
        ['每日一局' + (dd ? '（' + dd + '）' : ''), () => begin(true), 1],
        ['庙会商店', () => menu('shop'), 1],
        ['图鉴成就', () => menu('dex'), 1],
        ['练功房', () => labSetup(), 1],
        ...flagEntry(() => menu('flag')),
        ['收拜年帖', () => menu('card'), 1],
        ['存档备份', () => menu('save'), 1],
        ...(touch ? [['操作设置', () => menu('ctl'), 1]] : []),
      ],
    });
  }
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
    panel('操作设置', '按住画面任何地方拖动都能走，哪只手都行', {
      html: ctlHtml() + turnHtml() + qualHtml(),
      back: () => menu(),
      acts: [['返回', () => menu()]],
    });
  if (pg === 'card') cardPage();
  if (pg === 'save') svPage();
  if (pg === 'dex') panel('图鉴成就', '', { html: dexHtml(), back: () => menu(), acts: [['返回', () => menu()]] });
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
  if (d.lab !== undefined || d.qual !== undefined || d.hand || d.turn) return;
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
  if (d.ch) {
    if (chHid(d.ch)) {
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
