// 守岁简报：结算页的大字报。每条标题都由这一局真实发生的事触发，没有发生就不写。
// 只读状态，不用随机数（句式按本局数字轮换），不影响玩法。
import { LOTS } from './lot-data';
import { P, T, BS, M } from './state';
import { clock, hash } from './util';
import { WP, evoName } from './data-gear';
import { CH, GOD, ENAME } from './data-world';
import { CPS, CP_B, CP_L, CP_U } from './couplet';

export type BriefEnd = 'win' | 'dead' | 'quit' | 'dawn';
export type BriefItem = { id: string; w: number; t: string };

const briefWho = () => CH[P.ch].n;
// 最后一下是谁打的
function briefFoe() {
  const h = String(P.hitBy || '');
  if (h === 'bullet') return '一发妖气弹';
  if (h === 'ring') return '地上的红圈';
  const elite = h.startsWith('elite:'),
    n = ENAME[elite ? h.slice(6) : h];
  return n ? (elite ? '精英' : '') + n : '';
}

// 第一条：这一局怎么收的场
function briefLead(end: BriefEnd): [string, string[]] {
  const who = briefWho(),
    at = clock(T);
  if (end === 'dawn')
    return ['dawn', [`${who}守到天亮，一夜没合眼`, `头版：${who}把太阳等出来了`, `天亮了，${who}还站着`]];
  if (end === 'quit') {
    if (P.dm) return ['quit', [`死斗打到 ${at}，${who}决定见好就收`, `${who}鸣金收兵，时间停在 ${at}`]];
    if (P.won)
      return [
        'quit',
        [`${who}见好就收，揣着战果回屋了`, `赶跑年兽还不算，守到 ${at} 才回屋`, `${who}宣布：今年就守到这儿`],
      ];
    return ['quit', [`${who}守到 ${at} 先回屋了`, `本村快讯：${who}中途收摊`, `${who}说下回接着守`]];
  }
  if (end === 'win') {
    if (P.nianAway)
      return [
        'scared',
        [`年兽吓得掉头就跑，${who}赢了`, `震惊全村：年兽被吓跑了`, `年兽连夜搬家，再也不敢敲${who}的门`],
      ];
    return ['beat', [`${who}打赢年兽，全村加饺子`, `年兽认输！${who}今晚最神气`, `本村头条：年兽被${who}放倒了`]];
  }
  // 倒下
  const foe = briefFoe(),
    boss = BS.find(b => b.fin && b.hp > 0);
  if (P.dm) return ['dmdead', [`死斗撑到 ${at}，${who}光荣下场`, `妖怪越打越凶，${who}终于躺平`]];
  if (P.won)
    return [
      'afterdead',
      [`赶跑年兽之后，${who}在 ${at} 歇菜了`, `通关归通关，${who}还是被放倒了`, `${who}接着守岁，守到 ${at}`],
    ];
  if (boss) {
    const left = Math.max(1, Math.ceil((boss.hp / boss.mhp) * 100));
    return [
      'bossdead',
      [`年兽还剩 ${left}% 血，${who}先躺下了`, `就差 ${left}%！${who}和年兽约好再打`, `${who}跟年兽打到只差 ${left}%`],
    ];
  }
  if (foe)
    return ['dead', [`${who}被${foe}放倒，时间 ${at}`, `本村奇闻：${foe}撂倒了${who}`, `${foe}得手，${who}明年再来`]];
  return ['dead', [`${who}守到 ${at} 倒下了`, `${who}今晚提前睡着了（${at}）`]];
}

// 其余候选：只有条件成立才进来。w 越大越优先
function briefFacts(): [string, number, string[]][] {
  const out: [string, number, string[]][] = [],
    add = (id: string, w: number, ...t: string[]) => out.push([id, w, t]),
    h = P.hap || ({} as any),
    had = h.had || {},
    c = P.cp || ({} as any),
    n = P.kills;

  // 电话
  if (h.used) add('phoneSave', 10, '关键时刻家里来电，这一下硬是扛住了', '一通回电救了场，家里人还不知道');
  else if (h.call != null)
    add('phoneTalk', 7, '电话接了，话只说到一半', '家里那通电话，回头还得打', '接起电话聊两句，下半句还欠着');
  else if (had.phone)
    add('phoneMiss', 8, '村口座机响过，没人接', '家里打来电话，当事人忙着打妖怪', '红座机：我响了，你没来');
  // 麻将
  if (P.mjHu) add('mjHu', 9, '院里有人胡了！三缺一的都来看', '守岁不忘摸两圈，当场胡牌', '胡了胡了！妖怪被掀了一地');
  else if (P.mjPeng)
    add(
      'mjPeng',
      6,
      `麻将碰了 ${P.mjPeng} 次，愣是没胡`,
      `连碰 ${P.mjPeng} 回，就差那么一口气`,
      `牌局战报：碰 ${P.mjPeng}，胡 0`,
    );
  else if (had.mj) add('mjNone', 5, '满地麻将牌，一次都没碰上', '牌撒了一地，今晚手气在别处');
  // 求签
  const lots: string[] = P.lot?.all || [];
  if (lots.some(k => LOTS[k].r === 3)) add('lotTop', 7, '求签求到上上签，今晚手气真好', '签筒一晃，上上签自己蹦了出来');
  else if (lots.length > 1 && lots.every(k => LOTS[k].r < 2))
    add('lotBad', 8, `连抽 ${lots.length} 支坏签，签筒都不好意思了`, `求签 ${lots.length} 回，没一回顺心`);
  // 春联
  if (c.u && c.l) {
    const u = CP_U[c.u].s,
      l = CP_L[c.l].s;
    if (c.b) add('cpFull', 8, `横批「${CP_B[c.b].s}」高高挂起`, `${briefWho()}贴出一整副春联，横批「${CP_B[c.b].s}」`);
    else add('cpPair', 6, `门上贴了「${u}」`, `新春联亮相：下联是「${l}」`, `左右一对红纸，上联「${u}」`);
  } else if (c.u || c.l) {
    const s = c.u ? CP_U[c.u].s : CP_L[c.l].s;
    add('cpHalf', 6, `只贴了半副春联：「${s}」`, `对子贴一半，另一半不知所踪`);
  } else if (c.drops > 0 && T > CPS.at[0]) add('cpNone', 5, '红纸飘到院里，一张也没贴', '门框空着过年，邻居直摇头');
  // 跟头
  if (!P.rolls && T > 60) add('noRoll', 8, '全程一个跟头没翻，稳如门墩', '今晚零跟头，走得端端正正');
  else if (P.rolls >= 40)
    add(
      'manyRoll',
      7,
      `一晚翻了 ${P.rolls} 个跟头，地都蹭亮了`,
      `跟头大王：累计 ${P.rolls} 个`,
      `翻滚 ${P.rolls} 次，裤子先不行了`,
    );
  else if (P.rolls > 0) add('roll', 2, `翻了 ${P.rolls} 个跟头，姿势还行`, `跟头记录：${P.rolls} 个`);
  // 铜钱
  const cash = P.money | 0;
  if (cash >= 150)
    add(
      'rich',
      5,
      `揣着 ${cash} 铜钱回家，沉甸甸的`,
      `铜钱还剩 ${cash}，年货摊老板眼巴巴`,
      `兜里叮当响：还有 ${cash} 铜钱`,
    );
  else if (cash < 10) add('broke', 6, `兜里只剩 ${cash} 铜钱，比脸还干净`, `钱袋见底：${cash} 铜钱`);
  // 神明
  const gods: string[] = P.gods || [];
  if (gods.length >= 3)
    add('manyGods', 6, `一晚请神 ${gods.length} 回，香都不够点了`, `神明排班表：今晚出勤 ${gods.length} 次`);
  else if (gods.length) {
    const g = GOD[gods.at(-1)].n;
    add('god', 4, `${g}，今晚出过力`, `请来${g}，街坊纷纷围观`, `香火不断：${g}到场`);
  } else if (T > 240 && !P.card?.g) add('noGod', 3, '一位神明都没请，全靠自己', '今晚没烧香，胳膊腿自己扛');
  // 灯谜
  if (P.ridOk >= 2) add('ridGood', 6, `灯谜猜对 ${P.ridOk} 个，秀才认证`, `连猜带蒙答对 ${P.ridOk} 道灯谜`);
  else if (P.ridNo) add('ridBad', 6, '灯谜猜错，招来一圈小年兽', '谜底揭晓：不是他猜的那个');
  else if (P.ridOk) add('ridOne', 3, '猜中一道灯谜，当场领赏', '灯谜摊前露了一手');
  // 小毛贼和红包怪
  if (P.thiefBack) add('thiefBack', 7, '小毛贼落网，赃款加倍奉还', '偷钱不成倒赔钱，毛贼直喊冤');
  else if (P.thiefGot) add('thiefGot', 7, `小毛贼摸走 ${P.thiefGot} 铜钱，至今在逃`, `失窃启事：铜钱 ${P.thiefGot} 枚`);
  if (P.hbCaught) add('runner', 6, '长腿红包被当场追上', '大红包跑不过人，爆了一地铜钱');
  else if (P.hbGone) add('runnerGone', 6, '大红包做着鬼脸跑了', '追红包未果，红包：略略略');
  // 穷神
  const poor = P.p4;
  if (poor?.beat)
    add(
      'poorBye',
      8,
      '鞭炮一响，穷神欢欢喜喜出了村',
      ...(poor.back >= 5 ? [`送走穷神，口袋里倒出 ${poor.back | 0} 铜钱`] : []),
    );
  else if (poor?.took - poor?.back >= 1)
    add(
      'poorTook',
      7,
      `穷神揣走 ${(poor.took - poor.back) | 0} 铜钱，说明年还`,
      `破五没破成：穷神还欠 ${(poor.took - poor.back) | 0} 铜钱`,
    );
  // 别的见闻
  if (had.train)
    add('train', 4, '绿皮火车开进院子，乘务员很淡定', 'K1230 次途经本村，未停靠', '院里通了火车，虽然只有一趟');
  if (had.rain)
    add('rain', 4, '本村上空下了一场红包雨', '天上掉红包，地上热闹了一阵', '气象快讯：本村局部地区有红包雨');
  // 剩菜
  if (P.leftCaught) add('leftRun', 9, `${P.leftName}被追上了`, `长腿剩菜落网：${P.leftName}`);
  else if (P.leftAte) add('leftAte', 6, `上回的${P.leftName}，今晚没浪费`, `光盘行动：${P.leftName}下肚`);
  // 吃喝和打架
  if (P.eat >= 10) add('eat', 4, `一晚吃了 ${P.eat} 份好东西`, `胃口报告：${P.eat} 份，还说没饱`);
  if (P.cai >= 1) add('cai', P.cai >= 3 ? 6 : 4, `采青 ${P.cai} 次，生菜遭殃`, `醒狮采青 ${P.cai} 回，好彩头到手`);
  const evo = Object.keys(P.evo || {});
  if (evo.length) {
    const e = evoName(evo[0], P.evo[evo[0]]);
    add('evo', 3, `兵器升了档：「${e}」登场`, `铁匠认证：「${e}」打出来了`);
  }
  if (P.moodOn) add('mood', 3, '年味拉满，全院灯笼亮堂堂', '院里灯火通明，隔壁村都看见了');
  if (P.card) add('card', 5, `带着朋友的拜年帖上阵`, `帖子开路：朋友送的${WP[P.card.w].n}到岗`);
  if (P.flagRes === 'ok') add('flagOk', 7, '立下的 flag 居然做到了', '说到做到，村里刮目相看');
  else if (P.flagRes === 'no') add('flagNo', 6, '开局立的 flag 当场倒地', 'flag 倒了，好在不扣钱');
  // 垫底的几条，永远成立
  if (n > 0) add('kills', 1.5, `累计请走妖怪 ${n} 只`, `${n} 只妖怪今晚不敢回家`, `妖怪出勤 ${n} 只，全部劝退`);
  add('level', 1, `${briefWho()}练到了 ${P.lv} 级`, `功力见长：${P.lv} 级`);
  return out;
}

// 三到五条：第一条是结局，后面按分量挑，加一点按本局数字算的抖动
export function briefItems(end: BriefEnd): BriefItem[] {
  const seed = ((T * 10) | 0) + P.kills * 31 + P.lv * 7 + (M.plays?.n || 0) * 13,
    say = (t: string[], i: number) => t[Math.floor(hash(seed, i) * t.length) % t.length],
    [id, texts] = briefLead(end);
  const rest = briefFacts()
    .map(([k, w, t], i) => ({ id: k, w: w + hash(seed + 5, i) * 2.5, t: say(t, i + 1) }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 4);
  return [{ id, w: 99, t: say(texts, 0) }, ...rest];
}

const BRIEF_LAMP =
  '<svg class="brief-lamp" viewBox="0 0 24 34" aria-hidden="true"><path class="s" d="M12 0v5M9 28v6M12 28v6M15 28v6"/><path class="cap" d="M7 5h10v3H7zM7 25h10v3H7z"/><ellipse cx="12" cy="16.5" rx="11" ry="9"/><ellipse class="in" cx="12" cy="16.5" rx="5" ry="9"/></svg>';
export function briefHtml(end: BriefEnd) {
  if (P.lab) return '';
  const [a, ...b] = briefItems(end);
  return `<div class="brief">${BRIEF_LAMP}${BRIEF_LAMP}<h3>守岁简报</h3><p class="brief-top">${a.t}</p><ul>${b.map(o => `<li>${o.t}</li>`).join('')}</ul></div>`;
}
