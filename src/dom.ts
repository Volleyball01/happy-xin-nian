// 页面元素和环境判断

export const $ = (i: string): any => document.getElementById(i),
  cv: HTMLCanvasElement = $('c'),
  main = cv.getContext('2d');
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  touch = matchMedia('(pointer:coarse)').matches,
  appFull = touch && matchMedia('(display-mode:fullscreen)').matches, // 从手机桌面打开的安装版，本来就满屏
  canFs = !!document.fullscreenEnabled && !appFull; // iPhone 等不支持网页全屏的环境为 false，不显示按钮；安装版用不着也不显示
// 顶上 DOM 状态栏（和新手教学的条）最低到哪，CSS 像素：画布上的提示字要画在它下面，免得被盖住
export function hudLow(ids = ['row', 'boss', 'bfs', 'teach']) {
  let b = 0;
  for (const id of ids) {
    const el = $(id);
    const r = el && !el.hidden && el.getBoundingClientRect?.(); // 自动玩家的桩环境里没有这个
    if (r?.height > 0) b = Math.max(b, r.bottom);
  }
  return b;
}
