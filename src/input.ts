// 键盘、触屏和按钮
import { mode, joy, setJoy, M } from './state';
import { $, cv } from './dom';
import { master, muted, setMuted } from './audio';
import { saveMute } from './save';
import { labToggleKey, labEscape } from './lab';
import { resize } from './stats';
import { ult } from './items';
import { K, dash } from './loop';
import { take } from './panel';
import { pause } from './results';

addEventListener('keydown', e => {
  if (/^(Arrow|Space)/.test(e.code) && mode === 'play') e.preventDefault();
  K[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Space') dash();
  if (e.code === 'KeyQ' || e.code === 'KeyE') ult();
  if (e.code === 'KeyT' && labToggleKey()) return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (!labEscape()) pause();
  }
  if (e.code === 'KeyM') $('mute').click();
  const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
  if (n && mode === 'pick') take((n[1] as any) - 1);
});
addEventListener('keyup', e => (K[e.code] = false));
addEventListener('blur', () => {
  for (const k in K) K[k] = false;
  setJoy(null);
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
$('pause').onclick = e => {
  pause();
  e.currentTarget.blur();
};
export const setMute = () => {
  $('mute').classList.toggle('off', muted);
  if (master) master.gain.value = muted ? 0 : 0.45;
};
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
addEventListener('resize', resize);
