// 新手教学：只在第一局（或主菜单里点了重看）边玩边教，做到一步才出下一步，随时能跳过。
// 只看玩家的状态，不改难度，不用玩法随机数；每日一局、练功房、快速体验都不出。
import { P, M, T, mode } from './state';
import { $, touch, hudLow } from './dom';
import { savePart } from './save';
import { lefty } from './controls';
import { tipOn } from './advice';

export const TEACH = {
  move: 150, // 走多远算会走了
  kills: 5, // 打倒几只算看懂武器会自己打
  minSec: 2.5, // 每条至少亮几秒，来得及读
  waitSec: 25, // 等不到就自己往下走（大招那条除外）
  ultGiveUp: 240, // 到这个时间大招还没攒满，就不等了
  goalSec: 6, // 最后一条亮几秒
};
type TeachSt = { i: number; t: number; d: number; px: number; py: number; k0: number; r0: number; shown: boolean };

// M.teach：没有 = 没教过；1 = 教完或跳过了；2 = 主菜单点了重看
const tcFresh = () => !Object.keys(M.best || {}).length;
export const teachWill = (daily: boolean) => !daily && (M.teach === 2 || (!M.teach && tcFresh()));

export function teachBegin(daily: boolean) {
  P.teach =
    teachWill(daily) && !P.lab && !P.tour ? { i: 0, t: 0, d: 0, px: P.x, py: P.y, k0: 0, r0: 0, shown: true } : null;
}
export function teachEnd() {
  if (!P.teach) return;
  P.teach = null;
  M.teach = 1;
  savePart('teach');
}
const tcNext = (s: TeachSt) => {
  s.i++;
  s.t = 0;
  s.k0 = P.kills;
  s.r0 = P.rolls;
  s.shown = s.i !== 4; // 大招那条等攒满了才亮
};
const tcBtn = (n: string) => `${lefty() ? '左' : '右'}下角的“${n}”`;
// 每一步的话，和做到了没有
const TC_STEPS: { say: () => string; sub?: () => string; done: (s: TeachSt) => boolean }[] = [
  {
    say: () => (touch ? '在屏幕下半边按住拖一拖，人就走了' : '用 WASD 或方向键走两步'),
    sub: () => (touch ? '没声音的话，先看看手机是不是开了静音' : ''),
    done: s => s.d >= TEACH.move,
  },
  {
    say: () => '武器会自己打，你只管往妖怪那边靠',
    done: s => P.kills - s.k0 >= TEACH.kills || s.t > TEACH.waitSec,
  },
  {
    say: () => `捡铜钱涨经验。升级时三选一，${tipOn() ? '拿不准就选“推荐”' : '挑一样喜欢的'}`,
    done: () => P.lv >= 2,
  },
  {
    say: () => (touch ? `被围住了就点${tcBtn('翻滚')}，能冲出去` : '被围住了按空格翻滚，能冲出去'),
    done: s => P.rolls > s.r0 || s.t > TEACH.waitSec,
  },
  {
    say: () => (touch ? `大招攒满了，点${tcBtn('大招')}清一片` : '大招攒满了，按 Q 清一片'),
    done: s => (s.shown ? P.ult < 100 : T > TEACH.ultGiveUp),
  },
  {
    say: () => '目标：撑到年兽来，打赢它就过年了',
    done: s => s.t > TEACH.goalSec,
  },
];
export const TEACH_N = TC_STEPS.length;

// 在 step() 里每帧调一次，只在对局进行时
export function teachStep(dt: number) {
  const s = P.teach as TeachSt | null;
  if (!s) return;
  s.t += dt;
  s.d += Math.hypot(P.x - s.px, P.y - s.py);
  s.px = P.x;
  s.py = P.y;
  if (s.i === 4 && !s.shown && P.ult >= 100) {
    s.shown = true;
    s.t = 0;
  }
  if (s.shown && s.t < TEACH.minSec) return;
  if (!TC_STEPS[s.i].done(s)) return;
  if (s.i + 1 >= TC_STEPS.length) teachEnd();
  else tcNext(s);
}
// 现在要亮的话；没有就是空的
export function teachText(): { say: string; sub: string; n: string } | null {
  const s = P?.teach as TeachSt | null;
  if (!s || !s.shown || mode !== 'play') return null;
  const st = TC_STEPS[s.i];
  return { say: st.say(), sub: st.sub?.() || '', n: `${s.i + 1}/${TC_STEPS.length}` };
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
  }
  el.style.top = Math.round(hudLow(['row', 'boss', 'bfs']) + 6) + 'px';
}
$('teachx').onclick = (e: any) => {
  teachEnd();
  teachHud();
  e.currentTarget.blur();
};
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
