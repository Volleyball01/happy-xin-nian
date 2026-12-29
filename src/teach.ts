// 新手教学：只在第一局（或操作设置里点了重看）边玩边教，四条短话，做到了或过几秒就自动下一条，也能自己前后翻、随时跳过。
// 大招和目标不排在里面：目标在四条之后亮一下，大招攒满那一刻才亮，各亮一次。
// 只看玩家的状态，不改难度，不用玩法随机数；每日一局、练功房、快速体验都不出。
import { P, M, mode } from './state';
import { $, touch, hudLow } from './dom';
import { savePart } from './save';
import { lefty } from './controls';
import { tipOn } from './advice';
import { fast } from './speed';

export const TEACH = {
  move: 150, // 走多远算会走了
  kills: 5, // 打倒几只算看懂武器会自己打
  minSec: 2, // 每条至少亮几秒，来得及读（按真实时间，开倍速也一样）
  waitSec: 8, // 没做到也不等了，自己往下走
  goalSec: 6, // “目标”亮几秒
  ultSec: 10, // “大招满了”最多亮几秒，放了就收
};
// hold：玩家自己往回翻过，就停在这条等他点，不自动走
type TeachSt = { i: number; t: number; d: number; px: number; py: number; k0: number; r0: number; hold: boolean };
// k：正亮着哪条；goal、ult：亮过没有；full：大招刚才是不是满的
type HintSt = { k: '' | 'goal' | 'ult'; t: number; goal: boolean; ult: boolean; full: boolean };

// M.teach：没有 = 没教过；1 = 教完或跳过了；2 = 点了重看（进了那一局就用掉，没教完也不再重来）
const tcFresh = () => !Object.keys(M.best || {}).length;
export const teachWill = (daily: boolean) => !daily && (M.teach === 2 || (!M.teach && tcFresh()));

export function teachBegin(daily: boolean) {
  const on = teachWill(daily) && !P.lab && !P.tour;
  P.teach = on ? { i: 0, t: 0, d: 0, px: P.x, py: P.y, k0: 0, r0: 0, hold: false } : null;
  P.hints = on ? { k: '', t: 0, goal: false, ult: false, full: false } : null;
}
const tcDone = () => {
  if (M.teach === 1) return;
  M.teach = 1;
  savePart('teach');
};
export function teachEnd() {
  if (!P.teach) return;
  P.teach = null;
  tcDone();
}
function tcGo(s: TeachSt, i: number, hold = false) {
  if (i >= TC_STEPS.length) return teachEnd();
  s.i = Math.max(0, i);
  s.t = 0;
  s.d = 0;
  s.k0 = P.kills;
  s.r0 = P.rolls;
  s.hold = hold;
}
const tcBtn = (n: string) => `${lefty() ? '左' : '右'}下角的“${n}”`;
// 每一条的话，和做到了没有
const TC_STEPS: { say: () => string; sub?: () => string; done: (s: TeachSt) => boolean }[] = [
  {
    say: () => (touch ? '按住屏幕拖一拖，人就走了' : '用 WASD 或方向键走两步'),
    sub: () => (touch ? '没声音的话，先看看手机是不是开了静音' : ''),
    done: s => s.d >= TEACH.move,
  },
  { say: () => '武器会自己打，你只管往妖怪那边靠', done: s => P.kills - s.k0 >= TEACH.kills },
  {
    say: () => `捡铜钱涨经验。升级时三选一，${tipOn() ? '拿不准就选“推荐”' : '挑一样喜欢的'}`,
    done: () => P.lv >= 2,
  },
  {
    say: () => (touch ? `被围住了就点${tcBtn('翻滚')}，能冲出去` : '被围住了按空格翻滚，能冲出去'),
    done: s => P.rolls > s.r0,
  },
];
export const TEACH_N = TC_STEPS.length;
const HINT_SAY = {
  goal: () => '目标：撑到年兽来，打赢它就过年了',
  ult: () => (touch ? `大招攒满了，点${tcBtn('大招')}清一片` : '大招攒满了，按 Q 清一片'),
};
function hintOff(h: HintSt) {
  if (h.k) h[h.k] = true;
  h.k = '';
  if (h.goal && h.ult) P.hints = null;
}
// 四条教完（或跳过）以后的两条单独提示
function hintStep(h: HintSt, sec: number) {
  // 放过一次大招就是会了，不用再提
  if (h.full && P.ult < 100) h.ult = true;
  h.full = P.ult >= 100;
  if (P.teach) return;
  if (h.k) {
    h.t += sec;
    if (h.t > (h.k === 'goal' ? TEACH.goalSec : TEACH.ultSec) || (h.k === 'ult' && h.ult)) hintOff(h);
  } else if (!h.goal || (h.full && !h.ult)) {
    h.k = h.goal ? 'ult' : 'goal';
    h.t = 0;
  } else if (h.ult) P.hints = null;
}

// 在 step() 里每帧调一次，只在对局进行时
export function teachStep(dt: number) {
  const s = P.teach as TeachSt | null,
    sec = dt / fast; // 倍速是一帧多走几步，折回真实的秒数
  if (P.hints) hintStep(P.hints, sec);
  if (!s) return;
  if (M.teach === 2) tcDone();
  s.t += sec;
  s.d += Math.hypot(P.x - s.px, P.y - s.py);
  s.px = P.x;
  s.py = P.y;
  if (s.hold || s.t < TEACH.minSec) return;
  if (s.t > TEACH.waitSec || TC_STEPS[s.i].done(s)) tcGo(s, s.i + 1);
}
// 现在要亮的话；没有就是空的。n 是“1/4”，单独提示没有编号
export function teachText(): { say: string; sub: string; n: string } | null {
  if (mode !== 'play') return null;
  const s = P?.teach as TeachSt | null,
    h = P?.hints as HintSt | null;
  if (s) return { say: TC_STEPS[s.i].say(), sub: TC_STEPS[s.i].sub?.() || '', n: `${s.i + 1}/${TC_STEPS.length}` };
  return h?.k ? { say: HINT_SAY[h.k](), sub: '', n: '' } : null;
}
let tcKey = '';
// 在 hud() 里调：摆在顶上状态栏下面，不挡主角和按钮
export function teachHud() {
  const el = $('teach');
  if (!el) return;
  const t = teachText();
  el.hidden = !t;
  if (!t) return;
  const key = t.n + t.say + t.sub;
  if (key !== tcKey) {
    tcKey = key;
    $('teachn').textContent = t.n;
    $('teachs').textContent = t.say;
    $('teachb').textContent = t.sub;
    $('teachb').hidden = !t.sub;
    $('teachn').hidden = $('teachl').hidden = $('teachr').hidden = !t.n;
    $('teachl').disabled = t.n.startsWith('1/');
    $('teachr').textContent = P.teach?.i === TEACH_N - 1 ? '完成' : '下一条';
    $('teachx').textContent = t.n ? '跳过' : '知道了';
  }
  el.style.top = Math.round(hudLow(['row', 'boss', 'bfs']) + 6) + 'px';
}
const tcTap = (f: () => void) => (e: any) => {
  f();
  teachHud();
  e.currentTarget.blur();
};
$('teachl').onclick = tcTap(() => P.teach && tcGo(P.teach, P.teach.i - 1, true));
$('teachr').onclick = tcTap(() => P.teach && tcGo(P.teach, P.teach.i + 1));
$('teachx').onclick = tcTap(() => (P.teach ? teachEnd() : P.hints && hintOff(P.hints)));
// 操作设置里的“重看新手教学”
export const teachHtml = () =>
  `<div class="pz-qual"><span>新手教学</span><div class="seg"><button type="button" data-teach="1"${M.teach === 2 ? ' class="on"' : ''}>${M.teach === 2 ? '下一局会教' : '下一局重看'}</button></div></div>`;
// 点了只记下“下一局重看”并改按钮字，停在原来的页面（主菜单的点击处理把 data-teach 放过去了）
export function teachClick(e: any) {
  const b = e?.target?.closest?.('[data-teach]');
  if (!b) return;
  M.teach = 2;
  savePart('teach');
  b.classList.add('on');
  b.textContent = '下一局会教';
}
$('menu').addEventListener('click', teachClick);
