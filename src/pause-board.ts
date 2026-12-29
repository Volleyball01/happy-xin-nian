// 暂停面板的内容：当前配置和效果，分清限时、用掉才没和整局保留
import { omenLeft } from './omen';
import { lotLeft } from './lot';
import { OMEN } from './omen-data';
import { godLeft, godKeep } from './gods';
import { ACCT } from './happen4-data';
import { rivalLine } from './rival';
import { P, setP, T, AL } from './state';
import { clock, pct } from './util';
import { END_CFG, endGoldOk, endShieldOk } from './endless';
import { icon } from './sprites';
import { WP, PS, SK, UP, SY, WP_SLOTS, PS_SLOTS, WP_MAX, PS_MAX, DUMP_HP, evoName, evoDesc } from './data-gear';
import { BUFF, SRC, DUR, CH } from './data-world';
import { syn, pw, area, cdr, luck, crit, speed, maxChg, rollCd, armor, ultRate, pickMul, xpMul, regen } from './stats';
import { MOOD } from './night';
import { FEAR, nianBosses } from './nianfight';
import { qualHtml } from './quality-ui';
import { sndHtml } from './sound-ui';
import { ctlHtml } from './controls';
import { tipHtml } from './advice';
import { yhBoard } from './shoplist';
import { flagBoard } from './flag';
import { CPS, CP_B, CP_L, CP_U, cpLeft, cpMul, cpPair, cpTextL, cpTextU } from './couplet';
import { DOOR, SEAL } from './door';
import { ZD, ZOO, zdIcon, zdSrc } from './zodiac';

import { YR } from './yuanri';
import { roleRows } from './roles';

// 只带指定宝物或限时效果时的属性值：面板上的单项数值直接用游戏的算式算出来
function pzProbe(ps = {}, bfs = {}) {
  const old = P;
  setP({ ch: old.ch, mhp: old.mhp, ps, bf: bfs, up: {}, mu: {}, sk: {}, rage: 1 } as any);
  try {
    return {
      pw: pw(),
      speed: speed(),
      cdr: cdr(),
      area: area(),
      luck: luck(),
      crit: crit(),
      armor: armor(),
      roll: rollCd(),
      ult: ultRate(),
      regen: regen(),
      pick: pickMul(),
      xp: xpMul(),
    };
  } finally {
    setP(old);
  }
}
const pzImg = k => `<img alt="" src="${icon(k)}">`;
const pzNum = n => (n >= 1e4 ? (n / 1e4).toFixed(1) + ' 万' : Math.round(n).toLocaleString());
const pzSign = x => (Math.round(x * 100) > 0 ? '+' : '') + pct(x);
const pzPips = (n, max) =>
  `<span class="pz-pips" aria-label="${n} / ${max} 级">${Array.from({ length: max }, (_, i) => `<i${i < n ? ' class="f"' : ''}></i>`).join('')}</span>`;
const pzBar = (label, d, sum) =>
  `<div class="pz-bar"><i style="width:${(d / sum) * 100}%"></i><span><span>${label} ${pzNum(d)}</span><span>${pct(d / sum)}</span></span></div>`;
const pzChip = (icn, name, text, cls = '', left = 1) =>
  `<div class="pz-chip ${cls}"><span class="pz-ring" style="--p:${Math.min(1, left) * 100}%"><i>${pzImg(icn)}</i></span><span><b>${name}</b>${text}</span></div>`;
const pzNone = t => `<p class="pz-none">${t}</p>`;
const pzSection = (title, body, extra = '') =>
  `<section><h2>${title}${extra ? ` <small>${extra}</small>` : ''}</h2>${body}</section>`;

function pzBuffText(k) {
  const a = pzProbe(),
    b = pzProbe({}, { [k]: 1 });
  return {
    laba: () => `每秒回血 ${(b.regen - a.regen).toFixed(1)}`,
    candy: () => `移速 ${pzSign(b.speed / a.speed - 1)}`,
    wine: () => `伤害 ${pzSign(b.pw / a.pw - 1)}，走路打晃`,
    cake: () => '身边的妖怪走不快',
    gold: () => (endGoldOk() ? '无敌' : '死斗里已失效'),
    mirror: () => '子弹弹回去',
    mist: () => '妖怪找不到你',
    shengshang: () => `伤害 ×${+(b.pw / a.pw).toFixed(2)}`,
    zuzong: () => `受伤 ${pzSign(b.armor / a.armor - 1)}，经验 ${pzSign(b.xp / a.xp - 1)}，好运`,
  }[k]();
}
function pzTimed() {
  const out = [];
  const add = (icn, name, left, total, text, bad?) =>
    out.push(pzChip(icn, `${name} ${Math.ceil(left)} 秒`, text, bad ? 'time bad' : 'time', left / total));
  for (const k in P.bf) if (P.bf[k] > 0) add(k, BUFF[k], P.bf[k], DUR[k], pzBuffText(k));
  for (const [k, n, t, l] of godLeft()) add(k, n, t, l, '还在帮你');
  if (P.clone) add('laotian', '分身', P.clone.t, DUR.clone, '陪你一起打');
  for (const [k, icn, name, text] of [
    ['villager', 'crowd', '街坊', '围着你放鞭炮'],
    ['guard', 'huang', '官兵', '护驾杀敌'],
  ]) {
    const a = AL.filter(q => q.k === k);
    if (a.length) add(icn, `${name} ${a.length} 人`, Math.max(...a.map(q => q.l - q.t)), DUR[k], text);
  }
  if (P.wx)
    P.wx.k === 'snow'
      ? add('mist', '下雪', P.wx.t, DUR.wx, '越跑越快，刹不住脚', 1)
      : add('mist', '子时', P.wx.t, DUR.wx, '妖怪更凶，经验翻倍', 1);
  const om = omenLeft();
  if (om && P.om.k !== 'empty') add(om[0].icon, om[0].n, om[1], OMEN.sec, om[0].d, om[0].bad);
  const lot = lotLeft();
  if (lot) add(...lot);
  if (P.nofood > T) add('curse', '断食守岁', P.nofood - T, DUR.nofood, '没有食物掉落', 1);
  return out.length ? `<div class="pz-chips">${out.join('')}</div>` : '<p class="pz-none">现在没有</p>';
}
function pzKept() {
  const use =
      (P.sh
        ? pzChip(
            'shield',
            `护盾 ${P.sh} 层`,
            !P.dm
              ? '挡一次少一层，不会过期'
              : endShieldOk()
                ? `死斗满 ${END_CFG.dm.shieldUntil / 60} 分钟后失效`
                : '死斗里已失效',
          )
        : '') +
      (P.rev ? pzChip('mazu', `妈祖渡海 ${P.rev} 次`, '倒下时复活，回复一半生命') : '') +
      (godKeep('yanwang') ? pzChip('yanwang', `阎王宽限 ${godKeep('yanwang')} 次`, '倒下时限时打够妖怪就还阳') : '') +
      (P.sweet ? pzChip('tanggua', '灶王爷的好话', `下个 Boss 血少 ${pct(ACCT.sweet)}`) : ''),
    run = [
      P.rage > 1 && `伤害 ×${P.rage.toFixed(2)}`,
      P.fast > 1 && `妖怪加速 ${pct(P.fast - 1)}`,
      P.cut && `生命上限扣了 ${Math.round(P.cut)}`,
    ].filter(Boolean);
  return (
    (use ? pzSection('用掉才没', `<div class="pz-chips">${use}</div>`) : '') +
    (run.length
      ? pzSection('赌局', `<div class="pz-chips">${pzChip('curse', '整局有效', run.join('，'), 'run')}</div>`)
      : '')
  );
}
function pzWeapon(k, sum) {
  const L = P.wp[k],
    w = WP[k],
    ev = P.evo[k],
    pair = PS[w.pair].n,
    lack = WP_MAX - L;
  let text,
    ok = false;
  const to = `「${w.ev}」${w.ev2 ? `或「${w.ev2}」` : ''}`;
  if (ev) text = evoDesc(k, ev);
  else if (P.ps[w.pair]) {
    ok = !lack;
    text = lack ? `「${pair}」已有，再升 ${lack} 级可进化` : `下次升级可进化成${to}`;
  } else if (Object.keys(P.ps).length >= PS_SLOTS) text = `宝物已满，这局配不到「${pair}」`;
  else text = `进化还缺「${pair}」` + (lack ? `和 ${lack} 级` : '');
  return `<div class="pz-w${ev ? ' evo' : ''}">${pzImg(k)}<div class="pz-hd"><b>${ev ? evoName(k, ev) : w.n}</b>${ev ? '<b>已进化</b>' : pzPips(L, WP_MAX)}</div><p${ok ? ' class="ok"' : ''}>${text}</p>${pzBar('本局伤害', P.dmg[k] || 0, sum)}</div>`;
}
// 宝物到当前等级的累计效果，一条一行
function pzTreasureText(k) {
  const L = P.ps[k],
    a = pzProbe(),
    b = pzProbe({ [k]: L });
  return {
    fu: () => [`伤害 ${pzSign(b.pw / a.pw - 1)}`],
    shoes: () => [`移速 ${pzSign(b.speed / a.speed - 1)}`],
    clock: () => [`武器冷却 ${pzSign(b.cdr / a.cdr - 1)}`],
    gourd: () => [`范围 ${pzSign(b.area / a.area - 1)}`],
    dump: () => [`生命 +${DUMP_HP * L}`, `回血 ${(b.regen - a.regen).toFixed(1)}/秒`],
    bowl: () => [`拾取 ${pzSign(b.pick / a.pick - 1)}`, `经验 ${pzSign(b.xp / a.xp - 1)}`],
    lock: () => [`受伤 ${pzSign(b.armor / a.armor - 1)}`],
    wind: () => [`翻滚冷却 ${pzSign(b.roll / a.roll - 1)}`, `大招 ${pzSign(b.ult / a.ult - 1)}`],
    rope: () => [`幸运 ${pzSign(b.luck - a.luck)}`, `暴击 ${pzSign(b.crit - a.crit)}`],
  }[k]();
}
function pzStats() {
  const cell = (name, v, d) => `<div class="${d > 0.001 ? 'up' : d < -0.001 ? 'dn' : ''}"><b>${v}</b>${name}</div>`,
    base = pzProbe(),
    sp = speed() / 160 - 1,
    cut = 1 - armor();
  return `<section class="pz-st" aria-label="当前属性">${
    cell('伤害', '×' + +pw().toFixed(2), pw() - 1) +
    cell('移速', pzSign(sp), sp) +
    cell('暴击率', pct(crit()), crit() - base.crit) +
    cell('减伤', pct(cut), cut) +
    cell(`翻滚 · ${rollCd().toFixed(1)} 秒`, `${maxChg()} 次`, maxChg() - 1) +
    cell('幸运', pzSign(luck() - 1), luck() - 1)
  }</section>`;
}
function pzCombos() {
  return SY.map((s, i) => ({ s, on: syn(i), a: Math.min(P.wp[s[0]] || 0, 3), b: Math.min(P.wp[s[1]] || 0, 3) }))
    .filter(c => P.wp[c.s[0]] || P.wp[c.s[1]])
    .sort((x, y) => Number(y.on) - Number(x.on) || y.a + y.b - (x.a + x.b))
    .map(
      ({ s, on, a, b }) =>
        `<div><p><b>${s[2]}</b>${on ? '<em>已触发</em>' : ''}</p>${WP[s[0]].n} ${a}/3 + ${WP[s[1]].n} ${b}/3<small>${s[3]}</small></div>`,
    )
    .join('');
}
function pzMood() {
  const cur = Math.max(0, Math.min(MOOD.max, Math.floor(P.mood))),
    full = P.moodOn || P.mood >= MOOD.max,
    hit = MOOD.hitRest > 0 ? `挨打后 ${MOOD.hitRest} 秒内，击退小怪不涨年味（精英和 Boss 照常）。` : '';
  return `<section class="pz-mood">
<h2>年味 <small>${cur} / ${MOOD.max}</small></h2>
<div class="pz-hp pz-moodbar" role="img" aria-label="年味 ${cur} / ${MOOD.max}"><i style="width:${(cur / MOOD.max) * 100}%"></i><span>${full ? '已满，灯火通明' : `现在 ${cur} / ${MOOD.max}`}</span></div>
<p><b>满了：</b>全院亮灯、放烟花，灯火一直亮着；年兽在场会害怕 ${MOOD.scareT} 秒（移速 ×${MOOD.scareSp}，受到的伤害 ×${MOOD.scareHurt}）。</p>
<p><b>怎么涨：</b>击退小怪每只 +${MOOD.kill}，越往后越少（${MOOD.killT} 秒时只有一半）；精英 +${MOOD.elite}，Boss +${MOOD.boss}；采青 +${MOOD.cai}，猜对灯谜 +${MOOD.riddle}。Boss 登场吼一声掉 ${MOOD.roar}（满格迎来年兽不掉）。</p>
${hit ? `<p><b>注意：</b>${hit}</p>` : ''}
</section>`;
}
// 年兽在场时，说清楚怎么吓跑它
function pzNian() {
  const b = nianBosses()[0];
  if (!b) return '';
  return `<section class="pz-mood">
<h2>怎么赶跑年兽 <small>已撕 ${b.layer || 0} / ${FEAR.layers} 层</small></h2>
<p><b>恐惧 ${Math.floor(b.fear || 0)}%：</b>涨满就撕掉一层纸，撕满 ${FEAR.layers} 层它就逃跑。把血打空也算赢。</p>
<p><b>怎么涨：</b>碰一下红灯笼 +${FEAR.lamp}、铜锣 +${FEAR.gong}、鞭炮 +${FEAR.crack}，哪个都行，离年兽越近涨得越多，用完 ${FEAR.back} 秒后再冒出来。醒狮吼 +${FEAR.ult}；灯笼、爆竹、铜锣这三样武器打中它也会涨一点。</p>
<p><b>加成：</b>年味越足涨得越快，最多多 ${Math.round(FEAR.mood * 100)}%。</p>
${cpPair() ? `<p><b>春联也能镇它：</b>院里会多一个空门框，走过去贴上，定住年兽 ${SEAL.sec} 秒，恐惧 +${SEAL.fear}。每撕一层可以再用一次。</p>` : ''}
</section>`;
}
// 春联：三条各是什么、现在的实际数值、还差多少触发
function pzCouplet(sum) {
  const c = P.cp;
  if (!c.u) return pzSection('春联', pzNone('还没有。捡到飘来的红纸就能贴：上联决定什么时候触发，下联决定触发什么'));
  const row = (icn, what, name, pips, text, more = '') =>
      `<div>${pzImg(icn)}<div class="pz-hd"><b><em>${what}</em>${name}</b>${pips}</div><p>${text}${more ? `<small>${more}</small>` : ''}</p></div>`,
    five = CP_B.five.every;
  return pzSection(
    '春联',
    `<div class="pz-cp">${
      row('cp_u_' + c.u, '上联', CP_U[c.u].s, pzPips(c.ul, CPS.max), cpTextU(), cpPair() ? cpLeft() : '还缺一条下联') +
      (c.l
        ? row(
            'cp_l_' + c.l,
            '下联',
            CP_L[c.l].s,
            pzPips(c.ll, CPS.max),
            cpTextL(c.l, c.ll, ...cpMul()),
            c.b === 'five'
              ? `再触发 ${five - (c.n % five)} 次是大号：${cpTextL(c.l, c.ll, ...cpMul(true))}`
              : c.b === 'twice'
                ? '每次触发放两次'
                : '',
          )
        : '') +
      (c.b ? row('cp_' + c.b, '横批', CP_B[c.b].s, '', CP_B[c.b].d()) : '')
    }${P.dmg.couplet ? pzBar('本局伤害', P.dmg.couplet, sum) : ''}</div>${
      cpPair()
        ? `<p class="pz-none">门框：凑齐时在身边落一道，之后隔 ${DOOR.gap} 秒且又触发 ${DOOR.n} 次，或者隔 ${DOOR.late} 秒且又触发过，就再落一道。立 ${DOOR.sec} 秒，挡住小怪和子弹，精英变慢，你能自由穿过。</p>`
        : ''
    }`,
    cpPair() ? `已触发 ${c.n} 次` : '',
  );
}
// 生肖：大招后半段是什么、平时有什么、强化到几级。没选就不提
function pzZodiac() {
  const z = P.zo;
  if (!z.k) return '';
  const o = ZOO[z.k];
  return pzSection(
    '生肖',
    `<div class="pz-cp"><div>${pzImg(zdIcon(z.k))}<div class="pz-hd"><b><em>${o.n}</em>${o.s}</b>${pzPips(z.lv, ZD.max)}</div><p>大招先放醒狮吼，再接这一招：${o.d(z.lv)}。<small>每次最多打掉每只 Boss ${+(ZD.cap * 100).toFixed(1)}% 的血，醒狮吼另算；招没放完时，击退妖怪攒大招只算 ${pct(ZD.busy)}</small></p></div><div>${pzImg(zdIcon(z.k))}<div class="pz-hd"><b><em>平时</em>一直有效</b></div><p>${o.p()}</p></div>${
      z.lv < ZD.max
        ? `<div>${pzImg(zdIcon(z.k))}<div class="pz-hd"><b><em>下一级</em>升级时偶尔能抽到</b></div><p>${o.up[z.lv]()}</p></div>`
        : ''
    }</div>`,
    `已强化 ${z.lv}/${ZD.max}`,
  );
}
// 有专门玩法的角色：现在到哪一步、每样管什么
function pzRole() {
  const L = roleRows();
  return L.length
    ? pzSection(
        CH[P.ch].n,
        `<div class="pz-cp">${L.map(r => `<div>${pzImg(r.i)}<div class="pz-hd"><b><em>${r.em}</em>${r.b}</b></div><p>${r.t}</p></div>`).join('')}</div>`,
      )
    : '';
}
// 《元日》：亮过一句以后才露面，没亮的只给一点提示
function pzYuanri() {
  const n = P.yr.lit.filter(Boolean).length;
  if (!n) return '';
  return pzSection(
    '《元日》',
    `<div class="pz-yr">${YR.poem.map((t, i) => (P.yr.lit[i] ? `<p class="on">${t}</p>` : `<p>？？？？？？？<small>${YR.hint[i]}</small></p>`)).join('')}</div>`,
    `${n} / 4 句`,
  );
}
export function pauseBoard() {
  const sum = Object.values(P.dmg as Record<string, number>).reduce((a, b) => a + b, 0) || 1,
    wp = Object.keys(P.wp),
    pk = Object.keys(P.ps),
    none = pzNone;
  const sks =
    Object.keys(P.sk)
      .map(k => `<span>${pzImg(k)}${SK[k].n}${SK[k].m > 1 ? ` ${P.sk[k]}/${SK[k].m}` : ''}</span>`)
      .join('') +
    Object.keys(P.up)
      .map(k => `<span>${pzImg(k)}${UP[k].n} ×${P.up[k]}</span>`)
      .join('');
  const combos = pzCombos();
  const other = Object.keys(P.dmg)
    .filter(k => !P.wp[k] && k !== 'couplet')
    .sort((a, b) => P.dmg[b] - P.dmg[a])
    .map(k => pzBar(WP[k] ? `${WP[k].n}（已换下）` : (k === 'ult' && zdSrc()) || SRC[k] || k, P.dmg[k], sum))
    .join('');
  return `<div class="pz">
<p class="pz-sub"><span>${clock(T)}</span><span>${P.lv} 级</span><span>${P.daily ? '每日一局' : P.df.n}</span><span>击退 ${P.kills}</span><span>铜钱 ${P.money | 0}</span></p>
<div class="pz-hp"><i style="width:${Math.max(0, Math.min(1, P.hp / P.mhp)) * 100}%"></i><span>生命 ${Math.ceil(P.hp)} / ${Math.round(P.mhp)}</span></div>
${pzNian()}
${flagBoard()}
<p class="pz-line">整局保留</p>
${pzSection('武器', wp.length ? `<div class="pz-ws">${wp.map(k => pzWeapon(k, sum)).join('')}</div>` : none('还没有武器'), `${wp.length}/${WP_SLOTS}`)}
${yhBoard() ? pzSection('年货单', yhBoard(), '只做记号') : ''}
${pzSection('限时效果', pzTimed(), '倒计时走完就没')}
${pzKept()}
${pzMood()}
${qualHtml()}${sndHtml()}${ctlHtml()}${tipHtml()}
${rivalLine() ? pzSection('隔壁村的狮子', pzNone(rivalLine())) : ''}
<p class="pz-line">以下整局保留</p>
${pzRole()}
${pzZodiac()}
${pzCouplet(sum)}
${pzYuanri()}
${pzSection(
  '宝物',
  pk.length
    ? `<div class="pz-ps">${pk
        .map(
          k =>
            `<div>${pzImg(k)}<b>${PS[k].n}</b>${pzPips(P.ps[k], PS_MAX)}${pzTreasureText(k)
              .map(t => `<small>${t}</small>`)
              .join('')}</div>`,
        )
        .join('')}</div>`
    : none('还没有宝物'),
  `${pk.length}/${PS_SLOTS}`,
)}
${pzStats()}
${pzSection('身手和小属性', sks ? `<div class="pz-sks">${sks}</div>` : none('还没有学到'))}
<div class="pz-two">${pzSection('连携进度', combos ? `<div class="pz-sy">${combos}</div>` : none('暂时没有相关武器'))}${pzSection('其他伤害', other ? `<div class="pz-oth">${other}</div>` : none('暂时没有'))}</div>
</div>`;
}
