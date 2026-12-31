// 键盘、触屏和按钮
import { mode, joy, setJoy, M, P } from './state';
import { $, cv, canFs, touch } from './dom';
import { FULL, toggleFull, turnShow } from './controls';
import { master, muted, setMuted } from './audio';
import { saveMute } from './save';
import { labToggleKey, labEscape, tourNext } from './lab';
import { resize } from './stats';
import { ult } from './items';
import { K, dash } from './loop';
import { take, panelBack } from './panel';
import { pause } from './results';
import { skipDown, skipGo, skipUp } from './skip';
import { fastNext } from './speed';
import { mapNow } from './map';

// 全屏。浏览器用 Esc 退出全屏时通常不把按键传给网页，所以退出时补一次暂停；用 F 或按钮退出则不打断
let fsLeftAt = -1e9;
$('full').hidden = !canFs;
$('fsb').hidden = !canFs || !touch; // 对局里也有一个，只给手机和平板；电脑按 F
$('full').onclick = $('fsb').onclick = e => {
  toggleFull();
  e.currentTarget.blur();
};
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement,
    tip = on ? '退出全屏' : '全屏';
  for (const b of [$('full'), $('fsb')]) {
    b.classList.toggle('off', on);
    b.setAttribute('aria-label', tip);
    b.title = tip;
  }
  turnShow();
  if (on) {
    FULL.lost = false;
    return;
  }
  if (!FULL.byUs) {
    fsLeftAt = performance.now();
    if (mode === 'play') {
      FULL.lost = true; // 点“继续”时接回来
      pause();
    }
  }
  FULL.byUs = false;
});

addEventListener('keydown', e => {
  if ((e.target as any)?.closest?.('input, textarea')) return; // 在填口令，别当快捷键
  // 用 Tab 选中了按钮时，空格归按钮
  if (e.code === 'Space' && (e.target as any)?.closest?.('button')) return;
  if (/^(Arrow|Space)/.test(e.code) && mode === 'play') e.preventDefault();
  K[e.code] = true;
  if (e.repeat) return;
  if ((e.code === 'Space' || e.code === 'Enter') && skipDown()) return;
  if (e.code === 'Space') dash();
  if (e.code === 'KeyQ' || e.code === 'KeyE') ult();
  if (e.code === 'KeyT' && labToggleKey()) return;
  if (e.code === 'KeyN' && tourNext()) return;
  if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey) toggleFull();
  // 有的浏览器退出全屏的那次 Esc 也会传进来，别让它把刚补的暂停又取消
  if (e.code === 'Escape' && performance.now() - fsLeftAt < 300) return;
  if (e.code === 'Escape' && mode === 'menu' && panelBack()) return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (!labEscape()) pause();
  }
  if (e.code === 'KeyM') $('mute').click();
  if (e.code === 'KeyG' && P?.map) $('cabig') && mode === 'pause' ? pause() : mode === 'play' && mapNow().open?.();
  if (e.code === 'KeyX' && !e.ctrlKey && !e.metaKey && !e.altKey && mode === 'play') fastNext();
  const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (n && mode === 'pick') take((n[1] as any) - 1);
});
addEventListener('keyup', e => {
  K[e.code] = false;
  if (e.code === 'Space' || e.code === 'Enter') skipUp();
});
$('skip').onclick = () => skipGo();
addEventListener('blur', () => {
  for (const k in K) K[k] = false;
  skipUp();
  setJoy(null);
});
// 手指按住不动，手机浏览器会弹长按菜单（查找、标记广告之类），盖住画面还会断掉摇杆。
// 画面上一直拦；对局中只拦画面和对局按钮，输入框、可选文字、图片照常长按
export const holdBlock = (t: any) =>
  !!t?.closest?.('canvas, #hud, #dash, #ult, #skip, #labbtn, #tourbtn') &&
  !t.closest('input, textarea, [contenteditable], img, .card-box, .sv, #shot, #panel');
cv.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('contextmenu', e => {
  if (mode === 'play' && holdBlock(e.target)) e.preventDefault();
});
cv.addEventListener('pointerdown', e => {
  if (mode === 'play' && !joy) {
    setJoy({ id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
  }
});
cv.addEventListener('pointermove', e => {
  if (joy && joy.id === e.pointerId) {
    joy.dx = e.clientX - joy.x;
    joy.dy = e.clientY - joy.y;
    const m = Math.hypot(joy.dx, joy.dy);
    if (m > 70) {
      joy.x += joy.dx * (1 - 70 / m);
      joy.y += joy.dy * (1 - 70 / m);
      joy.dx = e.clientX - joy.x;
      joy.dy = e.clientY - joy.y;
    }
  }
});
for (const n of ['pointerup', 'pointercancel'])
  cv.addEventListener(n, (e: PointerEvent) => {
    if (joy && joy.id === e.pointerId) setJoy(null);
  });
$('dash').addEventListener('pointerdown', e => {
  e.preventDefault();
  dash();
});
$('ult').addEventListener('pointerdown', e => {
  e.preventDefault();
  ult();
});
$('camap').onclick = e => {
  if (P?.map) mapNow().open?.();
  e.currentTarget.blur();
};
$('pause').onclick = e => {
  pause();
  e.currentTarget.blur();
};
export const setMute = () => {
  $('mute').classList.toggle('off', muted);
  $('snd').classList.toggle('off', muted);
  if (master) master.gain.value = muted ? 0 : 0.45;
};
$('snd').onclick = () => $('mute').click(); // 主界面上的那个
$('mute').onclick = e => {
  setMuted((M.mute = !muted));
  saveMute();
  setMute();
  e.currentTarget.blur();
};
setMuted(M.mute);
setMute();
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') pause();
});
addEventListener('resize', () => {
  setJoy(null); // 转屏后摇杆的起点就不对了
  resize();
  turnShow();
});
