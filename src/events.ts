// 请神、年货摊、赌局、灯谜
import { P, T, rn, M } from './state';
import { WP } from './data-gear';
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
  const f = 1 + T / 240,
    c = n => Math.round(n * f),
    own = Object.keys(P.wp),
    up = own.filter(k => P.wp[k] < 6);
  const fixW = o => {
    const ks = Object.keys(P.wp).filter(k => P.wp[k] < 6);
    if (!ks.includes(o.k)) o.k = ks.length ? ks[(rn.up() * ks.length) | 0] : null;
    return o.k;
  };
  const goods = [
    {
      k: 'dumpling',
      n: '热饺子一盘',
      dur: '立即生效',
      cost: c(12),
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
      cost: c(12),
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
            cost: c(20),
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
      cost: c(32),
      d: '马上请一位神明',
      go() {
        P.q.push(gods);
      },
    },
    {
      k: 'bowl',
      n: '签筒',
      dur: '用掉才没',
      cost: c(9),
      d: '换一批次数 +3',
      go() {
        P.rr += 3;
      },
    },
    { k: 'crowd', n: '换兵器', cost: c(10), d: '拿一件武器换另一件，等级不变', dur: '整局', swap: 1 },
  ];
  const keep = shuf(
    goods.filter(o => o.k !== 'shield' || endShieldOk()),
    rn.up,
  )
    .slice(0, 4)
    .concat([]);
  let list = keep;
  const show = () => {
    list = list.filter(o => !o.mo || fixW(o));
    ask('年货摊', `你有 ${P.money | 0} 铜钱`, list, { acts: [['走了', close, 1]] });
    if (list.some(o => o.cost === (P.money | 0) + 1)) ach('poor1');
  };
  for (const o of list) {
    const go = o.go;
    o.go = () => {
      if (o.swap) {
        swap(show, () => {
          P.money -= o.cost;
          list = list.filter(q => q !== o);
          show();
        });
        return;
      }
      list = list.filter(q => q !== o);
      go.call(o);
      show();
    };
  }
  show();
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
      d: '马上请一位神明，再得 30 铜钱',
      go() {
        P.nofood = T + DUR.nofood;
        P.money += 30;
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
