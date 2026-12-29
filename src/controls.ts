// 触屏操作设置：翻滚和大招按钮放哪边、转横屏。按住画面任何地方拖动都能走，所以换手只要换按钮的边。
import { M, setJoy } from './state';
import { $, touch, canFs } from './dom';
import { saveHand } from './save';

export const lefty = () => M.hand === 'l';
export const handTip = () => `拖动屏幕移动，${lefty() ? '左' : '右'}下角翻滚和放大招`;
const handShow = () => document.body.classList.toggle('lefty', lefty());
export function handSet(k: string) {
  M.hand = k === 'l' ? 'l' : '';
  saveHand();
  handShow();
  setJoy(null);
  for (const b of document.querySelectorAll('[data-hand]') as any)
    b.classList.toggle('on', (b.dataset.hand === 'l') === lefty());
}
// 只有安卓一类能全屏的浏览器让网页自己转横屏；iPhone 要靠转手机
const so = (): any => (typeof screen === 'undefined' ? null : screen.orientation);
export function canTurn() {
  return touch && canFs && typeof so()?.lock === 'function';
}
const wide = () => innerWidth > innerHeight;
// 手机：触屏、短边不到 600。平板、大屏和电脑默认就是横的，不问
export const isPhone = () => touch && typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 600;
// 横竖屏只问一次，老玩家也问一次（M.turnAsk 跟着设备走）
export const turnAskDue = () => isPhone() && !M.turnAsk;
export const turnScreen = () => turnTo(wide() ? 'portrait' : 'landscape');
// 浏览器转屏最多等这么久，过了还没结果就当没转成（有的浏览器拒绝时既不报错也不回话）
export const TURN_WAIT = 2.5;
export const TURN_FAIL = '这个浏览器不让网页转屏，请关掉手机的方向锁定，再把手机转过来';
// 转到指定方向（顺带全屏，画面能多出一截）；要在点按钮的那一下里调。转成了返回 true，被拒绝或等不到返回 false
export async function turnTo(to: 'portrait' | 'landscape') {
  // 等过了头就作废：全屏晚到了也不再锁方向，不然玩家已经开局，画面会突然转过去
  let over = false;
  const go = async () => {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (over) return false;
    await so().lock(to);
    return true;
  };
  let t: any;
  const late = new Promise<boolean>(r => (t = setTimeout(() => ((over = true), r(false)), TURN_WAIT * 1000)));
  const done = await Promise.race([go().catch(() => false), late]);
  clearTimeout(t);
  if (!done) {
    const p = $('turntip');
    if (p) p.textContent = TURN_FAIL;
  }
  return done;
}
export const ctlHtml = () =>
  touch
    ? `<div class="pz-qual"><span>翻滚和大招</span><div class="seg">${[
        ['l', '在左边'],
        ['r', '在右边'],
      ]
        .map(
          ([k, n]) =>
            `<button type="button" data-hand="${k}" class="${(k === 'l') === lefty() ? 'on' : ''}">${n}</button>`,
        )
        .join('')}</div></div>`
    : '';
export const turnHtml = () =>
  touch
    ? `<div class="pz-qual">${canTurn() ? '<span>屏幕</span><div class="seg"><button type="button" data-turn="1">横竖屏切换</button></div>' : ''}</div><p class="cd" id="turntip">${canTurn() ? '也可以直接把手机转过来' : '想横着玩：关掉手机的方向锁定，把手机转过来就行'}</p>`
    : '';
$('menu').addEventListener('click', e => {
  const d = e?.target?.closest?.('button')?.dataset;
  if (d?.hand) handSet(d.hand);
  if (d?.turn) turnScreen();
});
handShow();
