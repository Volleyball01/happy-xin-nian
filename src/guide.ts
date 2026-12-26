// 攻略区：基础、高级、推荐出装三页。内容在 guide-data.ts
import { $ } from './dom';
import { icon } from './sprites';
import { panel } from './panel';
import { menu } from './menu';
import { labDo, labSetup } from './lab';
import { PS, WP, evoName } from './data-gear';
import { yhDo, yhOpen } from './shoplist';
import { BUILDS, GUIDE_BASIC, GUIDE_PRO, buildSyn } from './guide-data';

const GD_TABS: [string, string][] = [
  ['basic', '基础'],
  ['pro', '高级'],
  ['build', '推荐出装'],
];
let gdTab = 'basic';
const gdTips = (l: [string, string][]) =>
  `<ol class="gd-tips">${l.map(([t, d]) => `<li><b>${t}</b>${d}</li>`).join('')}</ol>`;
const gdBuilds = () =>
  `<p class="gd-note">四套都让自动玩家在噩梦里打过，胜率差不多，挑顺手的就行。武器和宝物每局随机出现，凑不齐很正常，缺哪件就用带“推荐”的顶上。</p>${Object.entries(
    BUILDS,
  )
    .map(([k, b]) => {
      const evo = (w: string) => b.evo?.[w] || 1,
        syn = buildSyn(b.wp);
      return `<section class="gd-build"><h2>${b.n}</h2><div class="gd-wp">${b.wp
        .map(
          w =>
            `<div><img alt="" src="${icon(evo(w) === 2 ? WP[w].k2 : w)}"><b>${WP[w].n}</b><small>进化 ${evoName(w, evo(w))}</small><small>搭档 ${PS[WP[w].pair].n}</small></div>`,
        )
        .join(
          '',
        )}</div><p><b>宝物</b>${b.ps.map(p => PS[p].n).join('、')}</p><p><b>连携</b>${syn.join('、')}</p><p>${b.how}</p><div class="lab-presets"><button type="button" data-gd="lab" data-k="${k}">去练功房试试</button>${yhOpen() ? `<button type="button" data-gd="yh" data-k="${k}">抄进年货单</button>` : ''}</div></section>`;
    })
    .join('')}`;
export function guidePage() {
  panel('攻略', '', {
    html: `<div class="gd"><div class="seg" role="group" aria-label="攻略分类">${GD_TABS.map(([k, n]) => `<button type="button" data-gd="tab" data-k="${k}" class="${k === gdTab ? 'on' : ''}">${n}</button>`).join('')}</div>${gdTab === 'build' ? gdBuilds() : gdTips(gdTab === 'pro' ? GUIDE_PRO() : GUIDE_BASIC())}</div>`,
    back: () => menu(),
    acts: [['返回', () => menu()]],
  });
}
export function guideDo(a: string, k: string) {
  if (a === 'tab') {
    gdTab = k;
    guidePage();
  } else if (a === 'yh') {
    menu('yh');
    yhDo('build', k);
  } else if (a === 'lab') {
    labSetup();
    labDo('preset', k);
    $('lead').textContent = `已经换成「${BUILDS[k].n}」，点“开始练功”就能试`;
  }
}
$('menu').addEventListener('click', e => {
  const d = (e as any)?.target?.closest?.('button')?.dataset;
  if (d?.gd) guideDo(d.gd, d.k);
});
