// 画质运行时状态、存档勾连和暂停面板里的“画面”小开关。纯判断在 quality.ts。
import { M } from './state';
import { $ } from './dom';
import { saveQual } from './save';
import { qualNew, qualNorm, qualEff as levelOf, qualSetMode } from './quality';

export const Q = qualNew(qualNorm(M.qual));
M.qual = Q.mode;

export const qualMode = () => Q.mode;
export const qualNow = () => levelOf(Q);

const qualNames: [string, string][] = [
  ['auto', '自动'],
  ['full', '完整'],
  ['save', '省电'],
];

export function qualSet(mode: string) {
  const m = qualNorm(mode);
  M.qual = m;
  qualSetMode(Q, m);
  saveQual();
  qualMark();
}
function qualMark() {
  for (const b of document.querySelectorAll('[data-qual]') as any)
    b.classList.toggle('on', (b.dataset || {}).qual === Q.mode);
}
export function qualHtml() {
  return `<div class="pz-qual"><span>画面</span><div class="seg">${qualNames
    .map(([k, n]) => `<button type="button" data-qual="${k}" class="${Q.mode === k ? 'on' : ''}">${n}</button>`)
    .join('')}</div></div>`;
}
$('menu').addEventListener('click', e => {
  const b = e && e.target && e.target.closest ? e.target.closest('[data-qual]') : null;
  if (!b || b.disabled) return;
  qualSet((b.dataset || {}).qual);
});
