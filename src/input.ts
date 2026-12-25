// 键盘、触屏和按钮
import { mode, joy, setJoy, M } from './state';
import { $, cv, canFs } from './dom';
import { master, muted, setMuted } from './audio';
import { saveMute } from './save';
import { labToggleKey, labEscape, tourNext } from './lab';
import { resize } from './stats';
import { ult } from './items';
import { K, dash } from './loop';
import { take, panelBack } from './panel';
import { pause } from './results';
import { finaleSkip } from './finale';
import { lfSkip } from './lantern';
import { fastNext } from './speed';

// 全屏。浏览器用 Esc 退出全屏时通常不把按键传给网页，所以退出时补一次暂停；用 F 或按钮退出则不打断
let fsByUs = false,
  fsLeftAt = -1e9;
function toggleFull() {
  if (!canFs) return;
  if (document.fullscreenElement) {
    fsByUs = true;
    document.exitFullscreen().catch(() => (fsByUs = false));
  } else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}
$('full').hidden = !canFs;
$('full').onclick = e => {
  toggleFull();
  e.currentTarget.blur();
};
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement,
    tip = on ? '退出全屏' : '全屏';
  $('full').classList.toggle('off', on);
  $('full').setAttribute('aria-label', tip);
  $('full').title = tip;
  if (on) return;
  if (!fsByUs) {
    fsLeftAt = performance.now();
    if (mode === 'play') pause();
  }
  fsByUs = false;
});

addEventListener('keydown', e => {
  if ((e.target as any)?.closest?.('input, textarea')) return; // 在填口令，别当快捷键
  // 用 Tab 选中了按钮时，空格归按钮
  if (e.code === 'Space' && (e.target as any)?.closest?.('button')) return;
  if (/^(Arrow|Space)/.test(e.code) && mode === 'play') e.preventDefault();
  K[e.code] = true;
  if (e.repeat) return;
  if ((e.code === 'Space' || e.code === 'Enter') && lfSkip()) return;
  if (e.code === 'Space' && !finaleSkip()) dash();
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
  if (e.code === 'KeyX' && !e.ctrlKey && !e.metaKey && !e.altKey && mode === 'play') fastNext();
  const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
  if (n && mode === 'pick') take((n[1] as any) - 1);
});
addEventListener('keyup', e => (K[e.code] = false));
addEventListener('blur', () => {
  for (const k in K) K[k] = false;
  setJoy(null);
});
// 点一下（不是拖着走）跳过跨年演出
let tap: { id: number; x: number; y: number; at: number } | null = null;
cv.addEventListener('pointerdown', e => {
  tap = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
  if (mode === 'play' && !joy) {
    setJoy({ id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
  }
});
cv.addEventListener('pointerup', e => {
  if (
    tap?.id === e.pointerId &&
    performance.now() - tap.at < 350 &&
    Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14
  )
    lfSkip(false, true) || finaleSkip();
});
cv.addEventListener('pointermove', e => {
  if (tap?.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) >= 14) tap = null; // 拖出去过就不算点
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
});
