// 页面元素和环境判断

export const $ = (i: string): any => document.getElementById(i),
  cv: HTMLCanvasElement = $('c'),
  main = cv.getContext('2d');
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  touch = matchMedia('(pointer:coarse)').matches,
  canFs = !!document.fullscreenEnabled; // iPhone 等不支持网页全屏的环境为 false，不显示按钮
