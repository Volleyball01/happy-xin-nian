// 倍速：1、2、3 倍来回切。只管这次打开网页期间，不写存档
import { $ } from './dom';

export const FAST = [1, 2, 3];
export let fast = 1;
export function setFast(n: number) {
  fast = FAST.includes(n) ? n : 1;
  const b = $('spd');
  b.textContent = fast + '×';
  b.className = fast > 1 ? 'fast' : '';
  b.setAttribute('aria-label', `倍速，现在 ${fast} 倍`);
}
export const fastNext = () => setFast(FAST[(FAST.indexOf(fast) + 1) % FAST.length]);
$('spd').onclick = e => {
  fastNext();
  if (e?.currentTarget?.blur) e.currentTarget.blur();
};
