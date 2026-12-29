// 请神、年货摊、赌局、灯谜
import { P, T, rn, M } from './state';
import { WP, WP_MAX } from './data-gear';
import { godCan } from './gods';
import { GOD, GOD_ACH, RID, DUR } from './data-world';
import { sfx } from './audio';
import { shuf } from './save';
import { note, ach } from './stats';
import { ring } from './spawn';
import { close, ask } from './panel';
import { haveW } from './upgrades';
import { endShieldOk } from './endless';
import { moodAdd, MOOD } from './night';
import { riddleWin, riddleLose, riddleBar } from './happen';
import { SP } from './sprites';
import { dishAdd } from './happen4';
import { eventMoney, luxPrice, shopPrice } from './money';
import { MONEY } from './money-data';

export function gods() {
  const pool = shuf(
    Object.keys(GOD).filter(k => !(k === 'mazu' && P.dm) && godCan(k)),
    rn.up,
  );
  // 没请过的至少给一位，让人慢慢都见到。每日一局人人相同，不看个人进度
  if (!P.daily && pool.slice(0, 3).every(k => M.god[k])) {
    const i = pool.findIndex(k => !M.god[k]);
    if (i > 0) pool.unshift(...pool.splice(i, 1));
  }
  const o = pool.slice(0, 3).map(k => ({
    k,
    n: GOD[k].n,
    tag: '神明',
    d: GOD[k].d,
    dur: GOD[k].dur,
    go() {
      M.god[k] = 1;
      (P.gods ||= []).push(k); // flag、简报和拜年帖要用
      GOD[k].go();
      if (Object.keys(GOD).filter(q => M.god[q]).length >= GOD_ACH) ach('god');
      sfx('evo');
    },
  }));
  // 立了“一位都不请”的 flag，给一个不请的出口
  ask('请神明', '选一位保佑你', o, P.flag === 'nogod' && !P.gods ? { acts: [['不请了，守住 flag', close, 1]] } : {});
}
export function shop() {
  const own = Object.keys(P.wp),
    up = own.filter(k => P.wp[k] < WP_MAX);
  const fixW = o => {
    const ks = Object.keys(P.wp).filter(k => P.wp[k] < WP_MAX);
    if (!ks.includes(o.k)) o.k = ks.length ? ks[(rn.up() * ks.length) | 0] : null;
    return o.k;
  };
  const goods = [
    {
      k: 'dumpling',
      n: '热饺子一盘',
      dur: '立即生效',
      cost: shopPrice(MONEY.shopPrice.dumpling),
      d: '生命回满',
      go() {
        P.hp = P.mhp;
        dishAdd('dumpling');
      },
    },
    {
      k: 'shield',
      n: '门神画',
      dur: '用掉才没',
      cost: shopPrice(MONEY.shopPrice.shield),
      d: '护盾 +3，最多 6 层',
      go() {
        P.sh = Math.min(6, P.sh + 3);
      },
    },
    ...(up.length
      ? [
          {
            k: up[(rn.up() * up.length) | 0],
            n: '磨兵器',
            dur: '整局',
            cost: shopPrice(MONEY.shopPrice.sharpen),
            mo: 1,
            get d() {
              return `「${WP[this.k].n}」直接 +1 级`;
            },
            go() {
              P.wp[this.k]++;
            },
          },
        ]
      : []),
    {
      k: 'packet',
      n: '请神香',
      dur: '立即生效',
      cost: shopPrice(MONEY.shopPrice.packet),
      d: '马上请一位神明',
      go() {
        P.q.push(gods);
      },
    },
    {
      k: 'bowl',
      n: '签筒',
      dur: '用掉才没',
      cost: shopPrice(MONEY.shopPrice.bowl),
      d: '换一批次数 +3',
      go() {
        P.rr += 3;
      },
    },
    {
      k: 'crowd',
      n: '换兵器',
      cost: shopPrice(MONEY.shopPrice.swap),
      d: '拿一件武器换另一件，等级不变',
      dur: '整局',
      swap: 1,
    },
  ];
  const keep = shuf(
    goods.filter(o => o.k !== 'shield' || endShieldOk()),
    rn.up,
  ).slice(0, 4);
  const luxCost = luxPrice(P.luxN || 0);
  const lux = {
    k: 'stall',
    n: '豪华年货',
    dur: '每摊一次',
    cost: luxCost,
    lux: 1,
    cls: 'lux',
    d: `掏钱摆出 ${MONEY.luxPickFrom} 样好货，任挑 ${MONEY.luxPick} 样。可能有：武器升级、请神明、多选强化、护盾加回满血`,
    go() {},
  };
  let list = keep.concat([lux as any]);
  const show = () => {
    list = list.filter(o => !o.mo || fixW(o));
    ask(
      '年货摊',
      `你有 ${P.money | 0} 铜钱${P.lab ? '' : `。没花完的回家换成压岁钱，在这儿花掉的也按 ${Math.round(MONEY.shopPayback * 100)}% 算`}`,
      list,
      { acts: [['走了', close, 1]] },
    );
    if (list.some(o => o.cost === (P.money | 0) + 1)) ach('poor1');
  };
  for (const o of list) {
    const go = o.go;
    o.go = () => {
      if (o.lux) {
        P.shopSpent = (P.shopSpent || 0) + o.cost;
        P.luxN = (P.luxN || 0) + 1;
        list = list.filter(q => q !== o);
        openLux(o.cost, show);
        return;
      }
      if (o.swap) {
        swap(show, () => {
          P.money -= o.cost;
          P.shopSpent = (P.shopSpent || 0) + o.cost;
          list = list.filter(q => q !== o);
          show();
        });
        return;
      }
      P.shopSpent = (P.shopSpent || 0) + o.cost;
      list = list.filter(q => q !== o);
      go.call(o);
      show();
    };
  }
  show();
}
// 豪华年货：从 4 样里抽 3 样，任选 2 样
function openLux(cost: number, done: () => void) {
  const canUp = () => Object.keys(P.wp).some(k => P.wp[k] < WP_MAX);
  const pool = [
    {
      id: 'weapon',
      get k() {
        return Object.keys(P.wp).find(k => P.wp[k] < WP_MAX) || 'hp';
      },
      get n() {
        return MONEY.luxWeaponAll ? '武器全 +1 级' : '一件武器 +1 级';
      },
      dur: '已付款',
      get d() {
        return canUp()
          ? MONEY.luxWeaponAll
            ? '每件没满级的武器各 +1 级'
            : '随机一件没满级的武器 +1 级'
          : `武器都满级了，改成生命上限 +${Math.round(MONEY.luxHp * 100)}%`;
      },
    },
    { id: 'god', k: 'packet', n: '请一位神明', dur: '已付款', d: '马上请一位神明' },
    {
      id: 'pend',
      k: 'cp_twice',
      n: `多选${MONEY.luxPend === 2 ? '两' : MONEY.luxPend}次强化`,
      dur: '已付款',
      d: `升级时多选 ${MONEY.luxPend} 次强化`,
    },
    {
      id: 'shield',
      k: 'shield',
      get n() {
        return `护盾 +${MONEY.luxShield}${MONEY.luxFullHeal ? ' 回满血' : ''}`;
      },
      dur: '已付款',
      get d() {
        return `护盾 +${MONEY.luxShield}（最多 6 层）${MONEY.luxFullHeal ? '，生命回满' : ''}`;
      },
    },
  ];
  const opts = shuf(
      pool.filter(o => MONEY.luxOptions.includes(o.id) && (o.id !== 'shield' || endShieldOk())),
      rn.up,
    ).slice(0, MONEY.luxPickFrom),
    chosen: string[] = [];
  const apply = () => {
    for (const id of chosen) {
      if (id === 'weapon') {
        const ks = Object.keys(P.wp).filter(k => P.wp[k] < WP_MAX);
        if (ks.length) {
          const list = MONEY.luxWeaponAll ? ks : [ks[(rn.up() * ks.length) | 0]];
          for (const k of list) P.wp[k]++;
          note(`${list.length} 件武器各升 1 级`, 28);
        } else {
          const add = P.mhp * MONEY.luxHp;
          P.mhp += add;
          P.hp = Math.min(P.mhp, P.hp + add);
          note(`生命上限 +${Math.round(MONEY.luxHp * 100)}%`, 28);
        }
      } else if (id === 'god') P.q.push(gods);
      else if (id === 'pend') P.pend += MONEY.luxPend;
      else if (id === 'shield') {
        P.sh = Math.min(6, P.sh + MONEY.luxShield);
        if (MONEY.luxFullHeal) P.hp = P.mhp;
      }
    }
    sfx('evo');
  };
  const pick = (left: number, items: any[]) => {
    ask(
      '豪华年货',
      left === MONEY.luxPick
        ? `已付 ${cost} 铜钱，从这 ${items.length} 样里任选 ${MONEY.luxPick} 样`
        : `已付 ${cost} 铜钱，再选 ${left} 样`,
      items.map(o => ({
        ...o,
        get k() {
          return o.k;
        },
        go() {
          chosen.push(o.id);
          if (left > 1)
            pick(
              left - 1,
              items.filter(q => q !== o),
            );
          else {
            apply();
            done();
          }
        },
      })),
    );
  };
  pick(MONEY.luxPick, opts);
}
export function swap(back, done) {
  const alt = Object.keys(WP).filter(k => !P.wp[k] && haveW(k));
  if (!alt.length) return back();
  const choose = () =>
    ask(
      '换兵器',
      '换掉哪一件？',
      Object.keys(P.wp).map(k => ({
        k,
        n: WP[k].n,
        tag: P.wp[k] + ' 级',
        d: P.evo[k] ? '已进化，换掉就没了' : '换掉它',
        dur: '整局',
        go() {
          const L = P.wp[k],
            pickW = shuf(alt, rn.up).slice(0, 3);
          ask(
            '换成哪一件？',
            `新武器直接 ${L} 级`,
            pickW.map(q => ({
              k: q,
              n: WP[q].n,
              tag: L + ' 级',
              d: WP[q].d,
              dur: '整局',
              go() {
                delete P.wp[k];
                delete P.evo[k];
                P.wp[q] = L;
                M.seen[q] = 1;
                done();
              },
            })),
            { acts: [['不换了', choose, 1]] },
          );
        },
      })),
      { acts: [['不换了', back, 1]] },
    );
  choose();
}
export function gamble() {
  const own = Object.keys(P.wp).filter(k => P.wp[k] < 6),
    big = own.sort((a, b) => P.wp[b] - P.wp[a])[0];
  const o = [
    {
      k: 'curse',
      n: '以命相搏',
      tag: '生命上限 -35%',
      dur: '整局',
      d: big ? `「${WP[big].n}」直接满级` : '所有伤害 +30%',
      go() {
        P.cut = (P.cut || 0) + P.mhp * 0.35; // 只用于暂停面板显示
        P.mhp *= 0.65;
        P.hp = Math.min(P.hp, P.mhp);
        if (big) P.wp[big] = 6;
        else P.rage *= 1.3;
      },
    },
    {
      k: 'curse',
      n: '捅马蜂窝',
      tag: '敌人永久加速 12%',
      dur: '整局',
      d: '所有伤害永久 +30%',
      go() {
        P.fast = (P.fast || 1) * 1.12;
        P.rage *= 1.3;
      },
    },
    {
      k: 'curse',
      n: '断食守岁',
      tag: `${DUR.nofood} 秒没有食物掉落`,
      dur: `${DUR.nofood} 秒`,
      get d() {
        return `马上请一位神明，再得 ${eventMoney(MONEY.nofood)} 铜钱`;
      },
      go() {
        P.nofood = T + DUR.nofood;
        P.money += eventMoney(MONEY.nofood);
        P.q.push(gods);
      },
    },
    {
      k: 'curse',
      n: '引妖入院',
      tag: '立刻来两圈小年兽',
      dur: '立即生效',
      d: '多选两次强化',
      go() {
        ring(26, 300);
        ring(26, 380);
        P.pend += 2;
      },
    },
  ];
  ask('灶王爷的赌局', '想要好处，先付代价', shuf(o, rn.up).slice(0, 3), { acts: [['不赌了', close, 1]] });
}
export function riddle() {
  const r = RID[(rn.up() * RID.length) | 0];
  ask(
    '猜灯谜',
    r[0],
    shuf([1, 2, 3], rn.up).map(i => ({
      k: 'mi',
      n: r[i],
      go() {
        if (i === 1) {
          M.rid++;
          if (M.rid >= 10) ach('rid');
          riddleWin();
          moodAdd(MOOD.riddle);
          sfx('evo');
        } else {
          riddleLose();
          note(`错啦，是「${r[1]}」！妖怪来了`);
          ring(22);
        }
      },
    })),
    { html: riddleBar(SP.hlOn.url, SP.hlOff.url) },
  );
}
