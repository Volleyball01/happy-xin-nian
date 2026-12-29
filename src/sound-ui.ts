// 音乐和音效分开开关：操作设置和暂停面板里各一行。右上角的喇叭还是一键全关
import { M } from './state';
import { $ } from './dom';
import { savePart } from './save';
import { sndApply, musOn, sfxOn } from './audio';

export const sndHtml = () =>
  (
    [
      ['mus', '音乐', musOn()],
      ['sfx', '音效', sfxOn()],
    ] as [string, string, boolean][]
  )
    .map(
      ([k, n, on]) =>
        `<div class="pz-qual"><span>${n}</span><div class="seg">${[
          ['', '开'],
          ['off', '关'],
        ]
          .map(
            ([v, t]) =>
              `<button type="button" data-snd="${k}:${v}" class="${(v === 'off') === !on ? 'on' : ''}">${t}</button>`,
          )
          .join('')}</div></div>`,
    )
    .join('');
$('menu').addEventListener('click', (e: any) => {
  const b = e?.target?.closest?.('[data-snd]');
  if (!b) return;
  const [k, v] = b.dataset.snd.split(':');
  (M as any)[k] = v === 'off' ? 'off' : '';
  savePart(k);
  sndApply();
  for (const x of document.querySelectorAll(`[data-snd^="${k}:"]`) as any)
    x.classList.toggle('on', x.dataset.snd === b.dataset.snd);
});
