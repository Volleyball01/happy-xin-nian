// 触屏操作设置：翻滚和大招按钮放哪边、转横屏。按住画面任何地方拖动都能走，所以换手只要换按钮的边。
import { M, setJoy } from './state';
import { $, touch, canFs, appFull } from './dom';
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
  return touch && (canFs || appFull) && typeof so()?.lock === 'function';
}
const wide = () => innerWidth > innerHeight;
// 手机：触屏、短边不到 600。平板、大屏和电脑默认就是横的，不问
export const isPhone = () => touch && typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 600;
// 横竖屏只问一次，老玩家也问一次（M.turnAsk 跟着设备走）
export const turnAskDue = () => isPhone() && !M.turnAsk;
// 全屏的状态。byUs：是我们自己退的；lost：对局中被系统退掉了（安卓从屏幕边上划一下就算返回）；to：上次锁的方向
export const FULL = { byUs: false, lost: false, to: '' };
export function toggleFull() {
  if (!canFs) return;
  if (document.fullscreenElement) {
    FULL.byUs = true;
    FULL.to = '';
    document.exitFullscreen().catch(() => (FULL.byUs = false));
  } else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}
// 手机上点“继续”时，把被系统退掉的全屏和方向接回来；要在点按钮的那一下里调
export function fullBack() {
  if (!FULL.lost) return;
  FULL.lost = false;
  if (!touch || !canFs || document.fullscreenElement) return;
  const to = FULL.to;
  document.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    .then(() => to && so()?.lock?.(to))
    .catch(() => {});
}
export const turnScreen = () => turnTo(wide() ? 'portrait' : 'landscape');
// 浏览器转屏最多等这么久，过了还没结果就当没转成（有的浏览器拒绝时既不报错也不回话）
export const TURN_WAIT = 2.5;
let turnId = 0;
export const TURN_FAIL = '这个浏览器不让网页转屏，请关掉手机的方向锁定，再把手机转过来';
// 转到指定方向（顺带全屏，画面能多出一截）；要在点按钮的那一下里调。转成了返回 true，被拒绝或等不到返回 false
export async function turnTo(to: 'portrait' | 'landscape') {
  // 等过了头，或者又点了一次，这次就作废：全屏晚到了也不再锁方向，不然玩家已经开局，画面会突然转过去
  const id = ++turnId;
  let over = false,
    asked = false;
  const go = async () => {
    if (!appFull && !document.fullscreenElement)
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (over || id !== turnId) return false;
    asked = true;
    await so().lock(to);
    return true;
  };
  let t: any;
  const late = new Promise<boolean>(r => (t = setTimeout(() => ((over = true), r(false)), TURN_WAIT * 1000)));
  const done = await Promise.race([go().catch(() => false), late]);
  clearTimeout(t);
  if (id !== turnId) return done;
  if (done) FULL.to = to;
  else {
    // 锁方向已经发出去、只是还没回话：撤回，免得开局后才生效
    if (over && asked)
      try {
        so().unlock();
      } catch {}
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
// 屏幕：全屏和横竖屏，操作设置和暂停面板都有
const fullTxt = () => (document.fullscreenElement ? '退出全屏' : '进入全屏'),
  turnTxt = () => (wide() ? '转成竖屏' : '转成横屏');
export const turnHtml = () =>
  touch
    ? `${canFs || canTurn() ? `<div class="pz-qual"><span>屏幕</span><div class="seg">${canFs ? `<button type="button" data-full="1">${fullTxt()}</button>` : ''}${canTurn() ? `<button type="button" data-turn="1">${turnTxt()}</button>` : ''}</div></div>` : ''}<p class="cd" id="turntip">${canTurn() ? '' : '想横着玩：关掉手机的方向锁定，把手机转过来就行'}</p>`
    : '';
// 全屏或方向变了，把开着的面板上的字改对
export function turnShow() {
  for (const b of document.querySelectorAll('[data-full]') as any) b.textContent = fullTxt();
  for (const b of document.querySelectorAll('[data-turn]') as any) b.textContent = turnTxt();
}
$('menu').addEventListener('click', e => {
  const d = e?.target?.closest?.('button')?.dataset;
  if (d?.hand) handSet(d.hand);
  if (d?.turn) turnScreen();
  if (d?.full) toggleFull();
});
handShow();
